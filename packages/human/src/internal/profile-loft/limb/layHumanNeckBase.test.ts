import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanNeckBase } from "./layHumanNeckBase";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";
import { tapeHumanPlane } from "./tapeHumanPlane";

/** An upright trunk, so that a level of the body is a section of it. */
const WAY: readonly AutoMovieVector3Tuple[] = [[0, 850, 0], [0, 980, 0], [0, 1190, 0], [0, 1370, 0], [0, 1420, 0]];
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
const BODY: IAutoMovieHumanBodyMeasures = {
  ...humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS),
  cervicaleHeight: 1405, sideNeckPointHeight: 1395, suprasternaleHeight: 1330, cervicaleForward: -55,
};
/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
/** ESTIMATE: this far under the end of the throat the round of the chin has run out, in radii of the neck. */
const UNDER: number = 0.1;
/** A calliper reads a tenth of a millimetre. */
const CALLIPER: number = 0.1;

interface ILaid {
  readonly body: IAutoMovieHumanBodyMeasures;
  readonly form: IHumanLimbForm;
  readonly tube: IHumanLimbTube;
  readonly told: readonly string[];
}

function lay(change: Partial<IAutoMovieHumanBodyMeasures> = {}): ILaid {
  const body: IAutoMovieHumanBodyMeasures = { ...BODY, ...change };
  const told: string[] = [];
  const form: IHumanLimbForm = layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, (measure, _, asked, drawn) =>
    told.push(`${measure} ${asked.toFixed(1)}, drawn ${drawn.toFixed(1)}`));
  return { body, form, told, tube: prepareHumanLimbTube(form, WAY, AHEAD, body, undefined, undefined, true) };
}

const indexOf = ({ stations }: IHumanLimbForm, level: IHumanLimbForm.IStation["level"]): number =>
  stations.findIndex((station) => station.level === level);
const placeOf = (form: IHumanLimbForm, level: IHumanLimbForm.IStation["level"]): number => form.stations[indexOf(form, level)]!.place;
/** The level at which the neck has its own section. */
const neckOf = (form: IHumanLimbForm): number => form.stations.find(({ median, place }) => median?.front === undefined && place > placeOf(form, "sideNeck"))!.place;

function tapeOf({ body, form, tube }: ILaid): number {
  return tapeHumanNeckBase(tube.at, {
    cervicale: placeOf(form, "cervicale"), sideNeck: body.sideNeckPointHeight, low: placeOf(form, "suprasternale"), high: neckOf(form),
  });
}

/** The median skin at the height of a point, behind or before the bones. */
function median(tube: IHumanLimbTube, height: number, direction: -90 | 90): number {
  return tube.at(tube.placeOf([0, height, 0])!, direction)[2];
}

/** Places from one to another in steps of a hundredth of a bone. */
const between = (from: number, to: number): number[] =>
  Array.from({ length: Math.floor((to - from) * 100) + 1 }, (_, i) => from + i / 100);

describe("layHumanNeckBase", (): void => {
  test.each([
    ["the stated points", {}],
    ["a back point farther behind", { cervicaleForward: -65 }],
    ["a lower front point", { suprasternaleHeight: 1320 }],
  ])("draws the back and the front through %s", (_, change): void => {
    const { tube, body } = lay(change);
    // Both points end on bones of the upper chest: Young 1983 has them 0.344 of a standing woman's breadth over the acromia apart.
    const [way, down]: [number, number] = [0.344 * body.biacromialBreadth, body.cervicaleHeight - body.suprasternaleHeight];
    const front: number = body.cervicaleForward + Math.sqrt(way * way - down * down);
    const [back, before]: [number, number] = [median(tube, body.cervicaleHeight, -90), median(tube, body.suprasternaleHeight, 90)];
    assert.ok(Math.abs(back - body.cervicaleForward) < CALLIPER, `${back} for ${body.cervicaleForward}`);
    assert.ok(Math.abs(before - front) < CALLIPER, `${before} for ${front}`);
  });

  test("falls back from the chest to the notch all the way and without a corner", (): void => {
    const { form, tube } = lay();
    const [from, to]: [number, number] = [form.stations.find(({ section }) => section === "chest")!.place, placeOf(form, "suprasternale")];
    const line: AutoMovieVector3Tuple[] = Array.from({ length: 11 }, (_, i) => tube.at(from + (to - from) * i / 10, 90));
    const leans: number[] = line.slice(1).map(([, y, z], i) => Math.atan2(line[i]![2] - z, y - line[i]![1]) * 180 / Math.PI);
    assert.ok(leans.every((lean) => lean > 0), leans.join(" "));
    // Own: 5 degrees within a tenth of the way, some 15 mm. The breast wanes and the notch begins on it, and neither is a corner.
    assert.ok(leans.slice(1).every((lean, i) => Math.abs(lean - leans[i]!) <= 5), leans.join(" "));
  });

  test.each([
    ["throat straight from the notch", "suprasternale", 90], ["nape straight from the back point", "cervicale", -90],
  ] as const)("runs the %s through the neck's own section", (_, level, direction): void => {
    const { form, tube } = lay();
    const [low, high]: [number, number] = [placeOf(form, level), form.stations.at(-1)!.place];
    const [from, to]: AutoMovieVector3Tuple[] = [low, neckOf(form)].map((place) => tube.at(place, direction));
    const off: string[] = between(low, high).flatMap((place) => {
      const [, y, z]: AutoMovieVector3Tuple = tube.at(place, direction);
      const straight: number = from![2] + (to![2] - from![2]) * (y - from![1]) / (to![1] - from![1]);
      return Math.abs(z - straight) > BUDGET ? [`${(z - straight).toFixed(1)} at ${y.toFixed(1)}`] : [];
    });
    assert.deepEqual(off, []);
  });

  test("lets the trunk dive into the head only above the ring of the base", (): void => {
    const { form } = lay();
    assert.ok(form.reach.tip! >= placeOf(form, "cervicale") && form.reach.to > form.reach.tip!);
  });

  test("sinks the trunk to the depth of the join where the head leaves the neck, and on up to the atlas", (): void => {
    const { body, form: { reach: { tip, to } }, tube } = lay();
    const deep: number = HUMAN_HEAD_REACH.depth * body.neckCircumference / (2 * Math.PI);
    const [first, leave, end]: number[] = [tip!, tip! + HUMAN_HEAD_REACH.over, to].map((place) => sinkHumanLimb(tube, place, 0));
    assert.equal(first, 0);
    assert.ok(Math.abs(leave! - deep) < CALLIPER, `${leave} for ${deep}`);
    assert.ok(to === HUMAN_HEAD_REACH.end && end! > leave!);
  });

  test("narrows the sides from the shoulders into the neck without widening again", (): void => {
    const { body, form, tube } = lay();
    // The shoulders begin at the shoulder points. Below them the arm carries the skin on.
    const sides: number[] = between(tube.placeOf([0, body.acromialHeight, 0])!, form.stations.at(-1)!.place).map((place) =>
      Math.max(...Array.from({ length: 31 }, (_, i) => tube.at(place, 6 * i - 90)[0])));
    let [least, wider]: [number, number] = [Infinity, 0];
    for (const side of sides) [least, wider] = [Math.min(least, side), Math.max(wider, side - least)];
    assert.ok(wider <= CALLIPER, `wider again by ${wider}: ${sides.map((side) => side.toFixed(1)).join(" ")}`);
  });

  test("turns the line of the shoulders up into the neck without a ledge, however low the chin hangs", (): void => {
    const { body, form, tube } = lay();
    const [, y, z]: AutoMovieVector3Tuple = tube.at(neckOf(form), 90);
    const chins: readonly number[] = [y + 20, y - 10, y - 40];
    for (const laid of [form, ...chins.map((chin) => layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined, { way: [0, 0, -1], end: [0, chin, z] }))]) {
      const { at, placeOf: find }: IHumanLimbTube = prepareHumanLimbTube(laid, WAY, AHEAD, body, undefined, undefined, true);
      const sides: number[] = Array.from({ length: 15 }, (_, i) => at(find([0, body.sideNeckPointHeight + 2 * i, 0])!, 0)[0]);
      const narrows: number[] = sides.slice(1).map((side, i) => sides[i]! - side);
      // Seen from in front the trapezius rises ever steeper to the neck. Own: a tenth of a millimetre on two.
      assert.ok(narrows.slice(1).every((one, i) => one <= narrows[i]! + CALLIPER), narrows.map((one) => one.toFixed(2)).join(" "));
    }
  });

  test("lets the breadth at the side neck points meet the tape round the base", (): void => {
    // Through these points a base as narrow as the neck itself already measures 343 mm round, 99 % of the stated one.
    const readings = [1, 1.02, 1.04].map((share) => lay({ neckBaseCircumference: share * BODY.neckBaseCircumference }));
    assert.deepEqual(readings.flatMap(({ told }) => told), []);
    for (const laid of readings) {
      const { neckBaseCircumference } = laid.body;
      assert.ok(Math.abs(tapeOf(laid) - neckBaseCircumference) <= 0.5, `${tapeOf(laid)} for ${neckBaseCircumference}`);
    }
  });

  test("reads the tape on the neck alone as on the whole trunk", (): void => {
    // The trials of the breadth are fitted from the station under suprasternale on.
    const laid: ILaid = lay();
    const alone: IHumanLimbTube = prepareHumanLimbTube(
      laid.form, WAY, AHEAD, laid.body, undefined, undefined, true, indexOf(laid.form, "suprasternale") - 1);
    const [part, whole]: [number, number] = [tapeOf({ ...laid, tube: alone }), tapeOf(laid)];
    assert.ok(Math.abs(part - whole) <= 0.5, `${part} for ${whole}`);
  });

  test("leaves the chin its floor and gives the girth to the sides", (): void => {
    const { body, form, tube } = lay();
    const place: number = neckOf(form);
    const [, y, z]: AutoMovieVector3Tuple = tube.at(place, 90);
    const [, low, notch]: AutoMovieVector3Tuple = tube.at(placeOf(form, "suprasternale"), 90);
    // The throat runs on from the section to a level floor, so its end lies well over the tape.
    const under = (end: number): IHumanLimbForm => layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined,
      { way: [0, 0, -1], end: [0, y + 0.5 * (y - low), end + 0.5 * (end - notch)] });
    assert.deepEqual(under(z + 1), form);
    const { at }: IHumanLimbTube = prepareHumanLimbTube(under(z - 6), WAY, AHEAD, body, undefined, undefined, true);
    const throat: number = at(place, 90)[2];
    assert.ok(throat <= z - 6 + 0.5 + CALLIPER, `${throat} before ${z - 6}`);
  });

  test("has the stated girth round the neck, under a high chin and under a low one", (): void => {
    const { body, form, tube } = lay();
    const [, y, z]: AutoMovieVector3Tuple = tube.at(neckOf(form), 90);
    // Along the throat, which leans forward from the notch.
    const [, low, notch]: AutoMovieVector3Tuple = tube.at(placeOf(form, "suprasternale"), 90);
    const down: number = UNDER * body.neckCircumference / (2 * Math.PI) * (y - low) / Math.hypot(y - low, z - notch);
    const stated: readonly [number, IHumanLimbForm][] = [[y, form], ...[y + 20, y - 10, y - 20].map((chin): [number, IHumanLimbForm] =>
      [chin - down, layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined, { way: [0, 0, -1], end: [0, chin, z + 20] })])];
    for (const [height, laid] of stated) {
      // Behind the jaw the head carries the skin on where the trunk dives, so the trunk is read without its dive.
      const neck: IHumanLimbTube = prepareHumanLimbTube(
        { ...laid, reach: { ...laid.reach, tipDepth: 0 } }, WAY, AHEAD, body, undefined, undefined, true);
      const front: number = Math.min(height, neck.at(neckOf(laid), 90)[1]);
      const point: AutoMovieVector3Tuple = [0, front, median(neck, front, 90)];
      // The planes of a tailor are tried one by one, a degree apart.
      const girth: number = Math.min(...Array.from({ length: 46 }, (_, degree) => {
        const normal: AutoMovieVector3Tuple = [0, Math.cos(degree * Math.PI / 180), Math.sin(degree * Math.PI / 180)];
        return tapeHumanPlane(neck, { point, normal }, neck.placeOf([0, front + point[2] * normal[2] / normal[1], 0])!, 0.08);
      }));
      assert.ok(Math.abs(girth - body.neckCircumference) <= 0.5, `${girth} for ${body.neckCircumference} at ${front}`);
    }
  });

  test("has the neck's own section under the end of the throat, and over cervicale however low the chin hangs", (): void => {
    const { body, form, tube } = lay();
    const [, , z]: AutoMovieVector3Tuple = tube.at(neckOf(form), 90);
    // On an upright neck the section is level. The floor starts at the chin and falls back to the throat, which is nearly upright.
    for (const [chin, meets] of [[1425 + 8, 1425], [1400 + 8, 1400]] as const) {
      const laid: IHumanLimbForm = layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined, { way: [0, -0.2, -0.98], end: [0, chin, z + 8 * 0.98 / 0.2] });
      const { at }: IHumanLimbTube = prepareHumanLimbTube(laid, WAY, AHEAD, body, undefined, undefined, true);
      const own: number = at(neckOf(laid), 90)[1];
      const taped: number = meets - UNDER * body.neckCircumference / (2 * Math.PI);
      if (taped > body.cervicaleHeight + 10) assert.ok(Math.abs(own - taped) < BUDGET, `${own} for ${taped}`);
      assert.ok(own > body.cervicaleHeight, `${own} over ${body.cervicaleHeight}`);
      // The head still leaves the neck behind the jaw, and up to there the neck is no wider than at its tape.
      assert.equal(laid.reach.tip, form.reach.tip);
      const [low, high]: number[] = [neckOf(laid), laid.reach.tip!].map((place) => at(place, 0)[0]);
      assert.ok(Math.abs(high! - low!) <= CALLIPER, `${high} over ${low}`);
    }
  });

  test("tells of a tape that no breadth reaches and draws the nearest one", (): void => {
    // The neck above it alone is longer than this.
    const laid: ILaid = lay({ neckBaseCircumference: 0.8 * BODY.neckCircumference });
    assert.equal(laid.told.length, 1);
    const [measure, asked, , drawn]: string[] = laid.told[0]!.split(/,? /u);
    assert.deepEqual([measure, Number(asked)], ["neckBaseCircumference", Number(laid.body.neckBaseCircumference.toFixed(1))]);
    // The law reads its trials on the neck alone, to half a millimetre of tape.
    assert.ok(Math.abs(Number(drawn) - tapeOf(laid)) <= 0.5, `${drawn} for ${tapeOf(laid)}`);
  });

  test.each([
    ["suprasternaleHeight", { suprasternaleHeight: 1200 }],
    ["sideNeckPointHeight", { sideNeckPointHeight: 1320 }],
    ["cervicaleHeight", { cervicaleHeight: 1325 }],
  ] as const)("names %s where it puts the points out of their order", (measure, change): void => {
    const { form, told } = lay(change);
    assert.equal(form, HUMAN_TRUNK_FORM);
    assert.deepEqual(told.map((one) => one.split(" ")[0]), [measure]);
  });

  test("leaves a form without named levels as it is", (): void => {
    const plain: IHumanLimbForm = { ...HUMAN_TRUNK_FORM, stations: HUMAN_TRUNK_FORM.stations.map(({ level: _, ...station }) => station) };
    assert.equal(layHumanNeckBase(plain, WAY, BODY), plain);
  });
});
