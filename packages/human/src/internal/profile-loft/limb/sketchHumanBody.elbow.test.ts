import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import { broadenHumanElbow } from "./broadenHumanElbow";

/** Half a millimetre is less than a tape or a caliper tells. */
const SEEN: number = 0.5;

test("the skin of an elbow follows its girth and never falls short of the bone", (): void => {
  assert.equal(broadenHumanElbow(240, 60), 0.29 * 240);
  assert.equal(broadenHumanElbow(200, 62), 66);
});

test.each(["averageWoman", "averageMan", "heavyMan", "smallWoman", "child"] as const)(
  "the arm of %s narrows to its elbow and broadens again into the forearm", (name): void => {
    const { joints, body, sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params);
    const [shoulder, elbow, wrist]: AutoMovieVector3Tuple[] = ["leftUpperArm", "leftLowerArm", "leftHand"].map((joint) => joints[joint]!);
    // The joint bends about this axis, which an extended and a bent elbow share.
    const hinge: AutoMovieVector3Tuple = V.unit(V.cross(V.sub(elbow!, shoulder!), V.sub(wrist!, elbow!)))!;
    // The forearm broadens as far as its greatest girth, which its tape reads, and narrows from there to the wrist.
    const fullest: number = HUMAN_ARM_FORM.stations.find(({ section }) => section === "forearm")!.place - 2;
    // Between both bones, as a section at the joint stands. A plane across one bone alone cuts the bend at an angle.
    const along: AutoMovieVector3Tuple = V.unit(V.add(V.unit(V.sub(elbow!, shoulder!))!, V.unit(V.sub(wrist!, elbow!))!))!;
    const sections: { readonly way: number; readonly breadth: number }[] = sketches.arm!.rows.map((row) => {
      const across: number[] = row.map((point) => V.dot(point, hinge));
      const ahead: number[] = row.map((point) => V.dot(V.sub(point, elbow!), along));
      return { way: ahead.reduce((sum, value) => sum + value, 0) / row.length, breadth: Math.max(...across) - Math.min(...across) };
    }).filter(({ way }) => way >= -0.3 * V.distance(shoulder!, elbow!) && way <= fullest * V.distance(elbow!, wrist!));
    const ways: number[] = sections.map(({ way }) => way);
    const breadths: number[] = sections.map(({ breadth }) => breadth);
    assert.ok(ways.slice(1).every((way, i) => way > ways[i]! && way - ways[i]! < 15), "the sections of the arm are close and rise");
    const told: string = breadths.map((breadth, i) => `${ways[i]!.toFixed(0)}: ${breadth.toFixed(2)}`).join(", ");
    const least: number = breadths.indexOf(Math.min(...breadths));
    assert.ok(Math.abs(breadths[least]! - broadenHumanElbow(body.elbowCircumference, body.elbowBreadth)) <= 0.02 * body.elbowCircumference, told);
    assert.ok(Math.abs(ways[least]!) <= 0.1 * V.distance(shoulder!, elbow!), told);
    breadths.slice(1).forEach((breadth, i) => assert.ok((i < least ? breadths[i]! - breadth : breadth - breadths[i]!) > -SEEN, told));
  },
);
