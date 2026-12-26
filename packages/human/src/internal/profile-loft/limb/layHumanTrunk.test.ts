import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { HUMAN_ARM_FORM } from "./HUMAN_ARM_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanTrunk } from "./IHumanTrunk";
import { findHumanNeckSide } from "./findHumanNeckSide";
import { layHumanShoulder } from "./layHumanShoulder";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;
/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
const TURNS: readonly number[] = [-90, -45, 0, 45, 90];

/** The average people, the widest neck base on a heavy trunk, and the narrowest on a slight one. */
const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ["averageWoman", HUMAN_TEST_PEOPLE.averageWoman.params],
  ["averageMan", HUMAN_TEST_PEOPLE.averageMan.params],
  ["heavyMan", HUMAN_TEST_PEOPLE.heavyMan.params],
  ["largeMan", HUMAN_TEST_PEOPLE.largeMan.params],
  ["child", HUMAN_TEST_PEOPLE.child.params],
  ["eli", HUMAN_CAST.eli!.parameters],
];

/** Greatest distance of two skins at the same places and turns. */
function apart(a: IHumanLimbTube["at"], b: IHumanLimbTube["at"], from: number, to: number): { off: number; place: number } {
  let [off, worst]: [number, number] = [0, from];
  for (let place: number = from; place <= to; place += 0.05) for (const turn of TURNS) {
    const [p, q]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [a(place, turn), b(place, turn)];
    const one: number = Math.max(...p.map((value, k) => Math.abs(value - q[k]!)));
    if (one > off) [off, worst] = [one, place];
  }
  return { off, place: worst };
}

/** Points at which the sides of a face, or one line, pass a level of an axis. */
const cut = (corners: readonly AutoMovieVector3Tuple[], axis: 0 | 1, level: number): AutoMovieVector3Tuple[] =>
  corners.slice(corners.length > 2 ? 0 : 1).flatMap((b, i) => {
    const a: AutoMovieVector3Tuple = corners[corners.length > 2 ? (i + corners.length - 1) % corners.length : i]!;
    if ((a[axis] < level) === (b[axis] < level)) return [];
    const share: number = (level - a[axis]) / (b[axis] - a[axis]);
    return [[a[0] + share * (b[0] - a[0]), a[1] + share * (b[1] - a[1]), a[2] + share * (b[2] - a[2])]];
  });

/** Closed rows of a skin, from place to place and every fifth degree. */
function rowsOf({ at }: IHumanLimbTube, from: number, to: number): AutoMovieVector3Tuple[][] {
  return Array.from({ length: 41 }, (_, i) => from + (to - from) * i / 40).map((place) => Array.from({ length: 73 }, (_, k) => at(place, 5 * k)));
}

/** Places at which a course over the trunk turns by more than the final skin's budget for a length. */
function turnsOf(from: number, to: number, read: (place: number) => number): number[] {
  const turns: number[] = [];
  let [way, extreme, at]: [number, number, number] = [0, read(from), from];
  for (let i: number = 1; i <= 80; ++i) {
    const place: number = from + (to - from) * i / 80;
    const value: number = read(place);
    if (way * (value - extreme) > 0) [extreme, at] = [value, place];
    else if (Math.abs(value - extreme) > BUDGET) {
      if (way) turns.push(at);
      [way, extreme, at] = [Math.sign(value - extreme), value, place];
    }
  }
  return turns;
}

describe.each(PEOPLE)("layHumanTrunk of %s", (_, params): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(params);
  let laid: { readonly trunk: IHumanTrunk; readonly whole: IHumanLimbTube } | undefined;
  const fit = ({ way }: IHumanTrunk, form: IHumanLimbForm): IHumanLimbTube =>
    prepareHumanLimbTube(form, way, [0, 0, 1], body, undefined, undefined, true);
  const lay = (): NonNullable<typeof laid> => {
    if (!laid) {
      const trunk: IHumanTrunk = layHumanTrunk(joints, body);
      laid = { trunk, whole: fit(trunk, trunk.form) };
    }
    return laid;
  };

  const layArm = (): { readonly way: readonly AutoMovieVector3Tuple[]; readonly tube: IHumanLimbTube } => {
    const way: AutoMovieVector3Tuple[] = ["leftShoulder", "leftUpperArm", "leftLowerArm", "leftHand"].map((name) => joints[name]!);
    return { way, tube: prepareHumanLimbTube(layHumanShoulder(HUMAN_ARM_FORM, way, body), way, [0, 0, 1], body, undefined, undefined, true) };
  };

  test("gives the head the same neck as the trunk", (): void => {
    const { trunk: { neck, way }, whole } = lay();
    const joint: number = way.length - 2;
    const { off, place } = apart(neck.at, (at, turn) => whole.at(joint + at, turn), 0, 1);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}`);
  });

  test("lies level where the tapes and calipers of the waist and the bust are taken", (): void => {
    const { trunk: { form }, whole } = lay();
    const places: number[] = [...form.stations.flatMap(({ place, section }) => (section === "waist" || section === "chest" ? [place] : [])), form.breast!.place];
    const off: string[] = places.flatMap((place) => {
      const heights: number[] = TURNS.map((turn) => whole.at(place, turn)[1]);
      const lean: number = Math.max(...heights) - Math.min(...heights);
      return lean > CALLIPER ? [`${lean.toFixed(1)} mm at ${place.toFixed(2)}`] : [];
    });
    assert.deepEqual(off, []);
  });

  test("runs the back from the waist to cervicale in one arc", (): void => {
    const { trunk: { form }, whole } = lay();
    const [waist, cervicale]: [number, number] = [form.stations.find(({ section }) => section === "waist")!.place, form.stations.find(({ level }) => level === "cervicale")!.place];
    // Seen from the side, the outline is the outermost point beside the groove of the spine.
    const courses: Readonly<Record<string, (place: number) => number>> = {
      median: (place) => whole.at(place, -90)[2],
      outline: (place) => Math.min(...Array.from({ length: 13 }, (__, i) => whole.at(place, -90 + 5 * i)[2])),
    };
    const found: string[] = Object.entries(courses).flatMap(([name, read]) => {
      const turns: number[] = turnsOf(waist, cervicale, read);
      return turns.length <= 1 ? [] : [`${name} turns at ${turns.map((place) => `${place.toFixed(2)}: ${read(place).toFixed(1)}`).join(", ")}`];
    });
    assert.deepEqual(found, []);
  });

  test("has no shelf on its back behind the hanging shoulder", (): void => {
    const { trunk: { form }, whole } = lay();
    const { tube: arm } = layArm();
    const waist: number = form.stations.find(({ section }) => section === "waist")!.place;
    const beside: number = 0.8 * body.biacromialBreadth / 2;
    // Lowering the arm turns it about an axis from the back to the front, so its skin keeps its distance behind the shoulder.
    const skins: readonly AutoMovieVector3Tuple[][][] = [rowsOf(whole, waist, whole.reach.tip!), rowsOf(arm, arm.reach.root, 2)];
    /** The hindmost skin of the trunk and the arm at a height, that far beside the median. */
    const back = (height: number): number => Math.min(...skins.flatMap((rows) => rows.slice(1).flatMap((row, i) => row.slice(1).flatMap((far, k) => {
      const [low, next, near]: AutoMovieVector3Tuple[] = [rows[i]![k]!, rows[i]![k + 1]!, row[k]!];
      return [[low!, next!, far], [low!, far, near!]].flatMap((face) => {
        const [one, other]: AutoMovieVector3Tuple[] = cut(face, 1, height);
        return one && other ? cut([one, other], 0, beside).map(([, , z]) => z) : [];
      });
    }))));
    // The back runs down from the shoulder over the shoulder blade, so the skin at the notch does not stand out behind that lower down. The level
    // lies 60 mm lower on the average woman and at the same share of the stature on everybody.
    const [upper, lower]: number[] = [0, 60 / 1629].map((down) => back(body.suprasternaleHeight - down * body.stature));
    assert.ok(upper! >= lower! - 10, `${upper!.toFixed(1)} over ${lower!.toFixed(1)} at ${beside.toFixed(1)} from the median`);
  });

  test("has its shoulder on the stated acromion, where the arm goes on", (): void => {
    const { whole } = lay();
    const { biacromialBreadth, acromialHeight, sideNeckPointHeight } = body;
    // The skin lies over the bone at the stated breadth. Above it the shoulder has fallen from the neck in one line.
    const side = (height: number): number => {
      const place: number = AutoMovieGeometryIllinois.root((at) => whole.at(at, 0)[1] - height, 2, whole.reach.tip!, 1e-6, 60)!;
      return Math.max(...Array.from({ length: 19 }, (__, i) => whole.at(place, 45 - 5 * i)[0]));
    };
    const [edge, middle, neck]: number[] = [0, 0.5, 1].map((share) => side(acromialHeight + share * (sideNeckPointHeight - acromialHeight)));
    assert.ok(Math.abs(edge! - biacromialBreadth / 2) <= BUDGET, `${edge} for ${biacromialBreadth / 2}`);
    assert.ok(edge! > middle! && middle! > neck!, `${edge}, ${middle}, ${neck}`);
  });

  test("has its bust point as far from the side neck point as the tape over the skin says", (): void => {
    const { trunk: { form }, whole } = lay();
    const [waist, chest, notch]: number[] = [
      form.stations.find(({ section }) => section === "waist")!, form.stations.find(({ section }) => section === "chest")!, form.stations.find(({ level }) => level === "suprasternale")!,
    ].map(({ place }) => place);
    const bust: number = body.sex === "female" ? form.breast!.place : chest!;
    const turn: number = AutoMovieGeometryIllinois.root((one) => whole.at(bust, one)[0] - body.bustPointWidth / 2, 0, 90, 1e-3, 40)!;
    const [x, y, z]: AutoMovieVector3Tuple = whole.at(bust, turn);
    const [side, up, before]: AutoMovieVector3Tuple = findHumanNeckSide(whole.at, { sideNeck: body.sideNeckPointHeight, low: notch!, high: whole.reach.tip! }, [0, 0, 0]);
    const way: number = Math.hypot(x - side, y - up);
    // Seen in the plane that runs straight ahead through both points: out of it, along it and forward.
    const flat: AutoMovieVector3Tuple[][] = rowsOf(whole, bust - 0.1, whole.reach.tip!).map((row) => row.map(([px, py, pz]) =>
      [((px - side) * (y - up) - (py - up) * (x - side)) / way, ((px - side) * (x - side) + (py - up) * (y - up)) / way, pz - before]));
    const met: (readonly [number, number])[] = flat.slice(1).flatMap((row, i) => row.slice(1).flatMap((__, k) =>
      cut([flat[i]![k]!, flat[i]![k + 1]!, row[k + 1]!, row[k]!], 0, 0).map(([, along, forward]) => [along, forward] as const)))
      .filter(([along, forward]) => along > 0 && along < way && forward > along / way * (z - before));
    const tape: number = tapeHumanPoints([[0, 0], [way, z - before], ...met]) - Math.hypot(way, z - before);
    // A breast whose base would reach the waist or the notch goes no farther.
    const free: boolean = bust - waist! > form.breast!.fold + 0.01 && notch! - bust > form.breast!.upper + 0.01;
    assert.ok(!free || Math.abs(tape - body.sideNeckToBustPoint) <= BUDGET, `${tape} for ${body.sideNeckToBustPoint} at ${bust.toFixed(2)}`);
  });

  test("bends at cervicale once, from the back into the nape", (): void => {
    const { trunk: { form }, whole } = lay();
    const cervicale: number = form.stations.find(({ level }) => level === "cervicale")!.place;
    const slopes: number[] = Array.from({ length: Math.floor((form.reach.tip! - cervicale) / 0.05) + 1 }, (__, i) => {
      const [low, high]: AutoMovieVector3Tuple[] = [i, i + 1].map((k) => whole.at(cervicale + 0.05 * (k - 1), -90));
      return (high![2] - low![2]) / (high![1] - low![1]);
    });
    const least: number[] = slopes.map((__, i) => Math.min(...slopes.slice(0, i + 1)));
    // The back leans forward to cervicale and the nape rises straighter. A slope of a tenth is less than six degrees.
    assert.ok(slopes.every((slope, i) => slope - least[i]! <= 0.1), `leans by ${slopes.map((slope) => slope.toFixed(2)).join(" ")}`);
  });

  test("has one waist between the high hip and the chest, or one belly and one hollow at the ribs", (): void => {
    const { trunk: { form }, whole } = lay();
    const [hip, chest]: [number, number] = [form.hip!.highHip, form.stations.find(({ section }) => section === "chest")!.place];
    const half = (place: number): number => Math.max(...Array.from({ length: 19 }, (__, i) => whole.at(place, 45 - 5 * i)[0]));
    const turns: number[] = turnsOf(hip, chest, half);
    // Whose waist is stated longer than the ribs under the breast is broadest at the belly and narrowest at the ribs.
    const most: number = body.waistCircumference < body.underbustCircumference ? 1 : 2;
    assert.ok(turns.length <= most, `turns at ${turns.map((place) => `${place.toFixed(2)}: ${half(place).toFixed(1)}`).join(", ")}`);
  });

  test("carries the outer side of the arm in one arc from the acromion to the middle of the humerus", (): void => {
    const { way, tube: { at } } = layArm();
    const [x, y]: [number, number] = [way[2]![0] - way[1]![0], way[2]![1] - way[1]![1]];
    // Square to the humerus, away from the body.
    const out = (place: number): number => Math.max(...Array.from({ length: 36 }, (__, i) => at(place, 10 * i))
      .map(([px, py]) => ((py - way[1]![1]) * x - (px - way[1]![0]) * y) / Math.hypot(x, y)));
    const turns: number[] = turnsOf(0.95, 1.55, out);
    assert.ok(turns.length <= 1, `turns at ${turns.map((place) => `${place.toFixed(2)}: ${out(place).toFixed(1)}`).join(", ")}`);
  });

  test("keeps the trunk below the neck whatever breadth the neck base tries", (): void => {
    const { trunk, whole } = lay();
    const { stations }: IHumanLimbForm = trunk.form;
    // The section over the chest is the last one that no girth of the neck sizes.
    const chest: number = stations.findIndex(({ section }) => section === "chest");
    // Another trial of the tape moves only the sections from the side neck points on whose two sides the median sets.
    const side: number = stations.find(({ level }) => level === "sideNeck")!.place;
    const trial: IHumanLimbForm = {
      ...trunk.form,
      stations: stations.map((station) => station.place < side || station.median?.front === undefined || station.median.behind === undefined ? station : { ...station, ratio: 0.9 * station.ratio }),
    };
    const { off, place } = apart(whole.at, fit(trunk, trial).at, stations[0]!.place, stations[chest]!.place);
    assert.ok(off <= CALLIPER, `${off.toFixed(3)} mm at ${place.toFixed(2)}`);
  });
});
