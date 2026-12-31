import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { broadenHumanElbow } from "./broadenHumanElbow";

/** Half a millimetre is less than a tape or a caliper tells. */
const SEEN: number = 0.5;
/**
 * The middles of a forearm's sections lie on the line from the elbow to the wrist, within 1 mm to the sides. Source: ellipses at
 * 17 levels of six scanned forearms (PMC8079810). ESTIMATE: another 1 mm for the way from an ellipse to the skin.
 */
const MIDDLE: number = 2;

test("the skin of an elbow follows its girth and never falls short of the bone", (): void => {
  assert.equal(broadenHumanElbow(240, 60), 0.31 * 240);
  assert.equal(broadenHumanElbow(200, 62), 66);
});

test.each(["averageWoman", "averageMan", "heavyMan", "smallWoman", "child"] as const)(
  "the arm of %s narrows to its elbow and broadens again into the forearm", (name): void => {
    const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "arm");
    const [shoulder, elbow, wrist]: AutoMovieVector3Tuple[] = ["leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
    // The joint bends about this axis, which an extended and a bent elbow share.
    const hinge: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(elbow!, shoulder!), AutoMovieGeometrySolidVector.sub(wrist!, elbow!)))!;
    // The forearm broadens as far as its greatest girth, which its tape reads, and narrows from there to the wrist.
    const fullest: number = HUMAN_ARM_FORM.stations.find(({ section }) => section === "forearm")!.place - 2;
    // Between both bones, as a section at the joint stands. A plane across one bone alone cuts the bend at an angle.
    const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(elbow!, shoulder!))!, AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(wrist!, elbow!))!))!;
    const sections: { readonly way: number; readonly breadth: number; readonly aside: number }[] = sketches.arm!.rows.map((row) => {
      const across: number[] = row.map((point) => AutoMovieGeometrySolidVector.dot(point, hinge));
      const ahead: number[] = row.map((point) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(point, elbow!), along));
      const way: number = ahead.reduce((sum, value) => sum + value, 0) / row.length;
      const line: number = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.add(elbow!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(wrist!, elbow!), way / AutoMovieGeometrySolidVector.distance(elbow!, wrist!))), hinge);
      return { way, breadth: Math.max(...across) - Math.min(...across), aside: (Math.max(...across) + Math.min(...across)) / 2 - line };
    }).filter(({ way }) => way >= -0.3 * AutoMovieGeometrySolidVector.distance(shoulder!, elbow!) && way <= fullest * AutoMovieGeometrySolidVector.distance(elbow!, wrist!));
    const ways: number[] = sections.map(({ way }) => way);
    const breadths: number[] = sections.map(({ breadth }) => breadth);
    assert.ok(ways.slice(1).every((way, i) => way > ways[i]! && way - ways[i]! < 15), "the sections of the arm are close and rise");
    const told: string = breadths.map((breadth, i) => `${ways[i]!.toFixed(0)}: ${breadth.toFixed(2)}`).join(", ");
    const least: number = breadths.indexOf(Math.min(...breadths));
    const joint: number = ways.reduce((best, way, i) => (Math.abs(way) < Math.abs(ways[best]!) ? i : best), 0);
    for (const breadth of [breadths[least]!, breadths[joint]!])
      assert.ok(Math.abs(breadth - broadenHumanElbow(body.elbowCircumference, body.elbowBreadth)) <= 0.02 * body.elbowCircumference, told);
    // The elbow broadens over both epicondyles, so the arm is narrowest there or above them. A man's upper arm is hardly broader than his
    // elbow: 301 of girth and 108.3 of depth on 31 men (McConville et al. 1980) leave some 83 of breadth.
    assert.ok(ways[least]! <= 0.1 * AutoMovieGeometrySolidVector.distance(shoulder!, elbow!) && ways[least]! >= -0.2 * AutoMovieGeometrySolidVector.distance(shoulder!, elbow!), told);
    // From the joint to the greatest girth the forearm of an adult of average build broadens by a few millimetres only. Source: 0.96 of
    // it at the joint on six scanned adults (PMC8079810).
    if (name === "averageWoman" || name === "averageMan") assert.ok(breadths[joint]! >= 0.92 * breadths.at(-1)!, told);
    breadths.slice(1).forEach((breadth, i) => assert.ok((i < least ? breadths[i]! - breadth : breadth - breadths[i]!) > -SEEN, told));
    // The ulna lies under the skin from the olecranon to the wrist, so the back of a forearm is nearly straight. Its muscles swell before it.
    const lower: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(wrist!, elbow!))!;
    const upper: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(elbow!, shoulder!);
    const behind: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(upper, AutoMovieGeometrySolidVector.scale(lower, AutoMovieGeometrySolidVector.dot(upper, lower))))!;
    const course: { readonly way: number; readonly off: number }[] = sketches.arm!.rows.map((row) => {
      const offs: AutoMovieVector3Tuple[] = row.map((point) => AutoMovieGeometrySolidVector.sub(point, elbow!));
      const last: AutoMovieVector3Tuple = offs.reduce((far, off) => (AutoMovieGeometrySolidVector.dot(off, behind) > AutoMovieGeometrySolidVector.dot(far, behind) ? off : far));
      return { way: AutoMovieGeometrySolidVector.dot(last, lower) / AutoMovieGeometrySolidVector.distance(elbow!, wrist!), off: AutoMovieGeometrySolidVector.dot(last, behind) };
    }).filter(({ way }) => way >= 0.04 && way <= 0.9);
    // Under the tip of the olecranon the line bends no more than a round of 100 mm, or the light draws a band there. Own: a figure showed
    // turns of 10 to 14 degrees in 10 mm as one.
    const leans: { readonly way: number; readonly lean: number }[] = course.slice(1).map(({ way, off }, i) => {
      const step: number = (way - course[i]!.way) * AutoMovieGeometrySolidVector.distance(elbow!, wrist!);
      return { way: way * AutoMovieGeometrySolidVector.distance(elbow!, wrist!) - step / 2, lean: AutoMovieGeometryMath.atan2((off - course[i]!.off) / step, 1) };
    });
    assert.ok(leans.slice(1).every(({ way, lean }, i) => Math.abs(lean - leans[i]!.lean) <= Math.max(10, way - leans[i]!.way) / 100),
      leans.map(({ way, lean }) => `${way.toFixed(0)}: ${(lean * 180 / Math.PI).toFixed(1)}`).join(", "));
    const back: typeof course = course.filter(({ way }) => way >= 0.1);
    const [start, end] = [back[0]!, back.at(-1)!];
    const bow: number[] = back.map(({ way, off }) => off - start.off - (end.off - start.off) * (way - start.way) / (end.way - start.way));
    // Own: 5 mm on an adult forearm of 270 mm. A bow of 9.5 mm showed as a line round the arm.
    assert.ok(Math.max(...bow) <= 0.018 * AutoMovieGeometrySolidVector.distance(elbow!, wrist!), back.map(({ way, off }) => `${way.toFixed(2)}: ${off.toFixed(1)}`).join(", "));
    // A forearm swells to both sides alike.
    const middles: { readonly way: number; readonly aside: number }[] = sections.filter(({ way }) => way >= 0);
    assert.ok(middles.every(({ aside }) => Math.abs(aside) <= MIDDLE), middles.map(({ way, aside }) => `${way.toFixed(0)}: ${aside.toFixed(2)}`).join(", "));
  },
);
