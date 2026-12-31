import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { F_AVERAGE_PARAMETERS } from "../../../executable/F_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { placeHumanNeckTape } from "../../measure-landmarks/placeHumanNeckTape";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanNeckBase } from "./layHumanNeckBase";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { sinkHumanLimb } from "./sinkHumanLimb";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";
import { tapeHumanPlane } from "./tapeHumanPlane";

test("a pinned base preserves the selected throat residual for the whole trunk", () => {
  const residuals: number[][] = [];
  layHumanNeckBase(HUMAN_TRUNK_FORM, WAY,
    { ...BODY, neckBaseCircumference: 0.8 * BODY.neckCircumference },
    undefined, undefined, undefined, undefined, undefined,
    (neck, base) => residuals.push([neck, base]),
  );
  assert.equal(residuals.length, 1);
  const [neck, base] = residuals[0]!;
  assert.ok(neck! <= 1 && base! > 1);
});

test("a chin clear of the same throat still changes the height of its tape", () => {
  const height = (slope: number) => placeHumanNeckTape(
    { end: [0, 100, 10], way: [0, -slope, -1] },
    [[0, 0, 0], [0, 100, 0]],
    [[0, 50, -20], [0, 50, -10]],
  )[1];
  assert.equal(height(0), 85);
  assert.equal(height(1), 78);
});

/** An upright trunk, so that a level of the body is a section of it. */
const WAY: readonly AutoMovieVector3Tuple[] = [[0, 850, 0], [0, 980, 0], [0, 1190, 0], [0, 1370, 0], [0, 1420, 0]];
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
const BODY: IAutoMovieHumanBodyMeasures = {
  ...humanBodyAnatomyResolve(F_AVERAGE_PARAMETERS),
  cervicaleHeight: 1405, sideNeckPointHeight: 1395, suprasternaleHeight: 1330, cervicaleForward: -55,
};

test("the sternum supplies the missing support for the same calipers on either trunk", () => {
  // A deep front caliper makes the three-point curve turn too sharply.
  // With the fitted pair removed, the same depth needs the same fold.
  const { breast, ...bare } = HUMAN_TRUNK_FORM;
  assert.ok(breast);
  const fold = (form: IHumanLimbForm, sex: IAutoMovieHumanBodyMeasures["sex"]) =>
    layHumanNeckBase(form, WAY, { ...BODY, sex, chestDepth: 340 }).swellings.sternalFurrow!;
  const own = fold(HUMAN_TRUNK_FORM, "female");
  assert.equal(own.height, HUMAN_TRUNK_FORM.swellings.sternalFurrow!.height);
  const projected = fold(bare, "male");
  assert.ok(projected.height > own.height);
  assert.deepEqual(fold(bare, "female"), projected);
  assert.deepEqual(fold(HUMAN_TRUNK_FORM, "female"), own);
});

/** The final skin's budget for a length, in millimetres. */
const BUDGET: number = 2;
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

const indexOf = ({ stations }: IHumanLimbForm, level: IHumanLimbForm.Level): number =>
  stations.findIndex((station) => station.level === level || station.also === level);
const placeOf = (form: IHumanLimbForm, level: IHumanLimbForm.Level): number => form.stations[indexOf(form, level)]!.place;
/** The level at which the neck has its own section. */
const neckOf = (form: IHumanLimbForm): number => form.stations.find(({ median, place }) => median?.front === undefined && place > placeOf(form, "sideNeck"))!.place;

function tapeOf({ body, form, tube }: ILaid): number {
  const length = tapeHumanNeckBase(tube.at, {
    cervicale: placeOf(form, "cervicale"), sideNeck: body.sideNeckPointHeight, low: placeOf(form, "suprasternale"), high: neckOf(form),
  }).girth;
  assert.ok(length !== null);
  return length;
}

/** The median skin at the height of a point, behind or before the bones. */
function median(tube: IHumanLimbTube, height: number, direction: -90 | 90): number {
  return tube.at(tube.placeOf([0, height, 0])!, direction)[2];
}

/** Places from one to another in steps of a hundredth of a bone. */
const between = (from: number, to: number): number[] =>
  Array.from({ length: Math.floor((to - from) * 100) + 1 }, (_, i) => from + i / 100);

describe("layHumanNeckBase", (): void => {
  let fixture: ILaid | undefined;
  const original = (): ILaid => {
    fixture ??= lay();
    return fixture;
  };
  afterAll((): void => {
    fixture = undefined;
  });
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

  test("collar bone and hollow rise with the person's notch and side point, and no muscle stands on the neck", () => {
    const { form, tube, body } = original();
    const start = placeOf(form, "suprasternale");
    const end = tube.placeOf([0, body.sideNeckPointHeight, 0])!;
    assert.equal(form.swellings.notch!.place, start);
    let last = start;
    for (const name of ["clavicle", "clavicularHollow"]) {
      const place = form.swellings[name]!.place;
      assert.ok(place > last && place < end, name);
      last = place;
    }
    // The outline of the sides, the throat and the nape own the skin over the base. A swelling there would stand out as a knot.
    assert.deepEqual(Object.entries(form.swellings).filter(([, { place }]) => place > end && place < neckOf(form)).map(([name]) => name), []);
  });

  test("level shoulder landmarks share one section on each side of the neck base", (): void => {
    const { form, tube, body } = lay({
      acromialHeight: BODY.suprasternaleHeight,
      sideNeckPointHeight: BODY.cervicaleHeight,
    });
    const front = placeOf(form, "suprasternale");
    const back = placeOf(form, "cervicale");
    assert.equal(placeOf(form, "sideNeck"), back);
    const widths = form.stations.filter(({ alone }) => !alone || alone === "side");
    for (const place of [front, back])
      assert.equal(widths.filter((station) => Math.abs(station.place - place) < 1e-6).length, 1);
    assert.ok(Math.abs(tube.at(front, 0)[0] - body.biacromialBreadth / 2) < CALLIPER);
    assert.ok(Math.abs(tube.at(back, -90)[2] - body.cervicaleForward) < CALLIPER);
    assert.ok(form.shoulder && form.shoulder.half > 0);
  });

  test.each([0, 12])("reports an acromion %i mm above the side neck point and keeps a finite ridge", (over) => {
    const { told, form, tube } = lay({ acromialHeight: BODY.sideNeckPointHeight + over });
    assert.ok(told.some((note) => note.startsWith("acromialHeight ")));
    assert.equal(form.shoulder?.base, BODY.suprasternaleHeight);
    assert.ok(form.shoulder && form.shoulder.half > 0 && form.shoulder.half <= BODY.biacromialBreadth / 2);
    // The line of the shoulder ends with the tangent of the neck over it, however flat, and never past the straight line.
    assert.ok(form.shoulder.turn >= 0 && form.shoulder.turn <= 1);
    // No trunk section extends a whole stature from its own bone.
    for (const { place } of form.stations) {
      const { origin } = tube.frame(place);
      for (const turn of [-90, 0, 45, 90]) {
        const [x, y, z] = tube.at(place, turn);
        assert.ok(AutoMovieGeometryMath.hypot(x - origin[0], y - origin[1], z - origin[2]) < BODY.stature);
      }
    }
  });

  test("falls back from the chest to the notch all the way and without a corner", (): void => {
    const { form, tube } = original();
    const [from, to]: [number, number] = [form.stations.find(({ section }) => section === "chest")!.place, placeOf(form, "suprasternale")];
    const line: AutoMovieVector3Tuple[] = Array.from({ length: 11 }, (_, i) => tube.at(from + (to - from) * i / 10, 90));
    const leans: number[] = line.slice(1).map(([, y, z], i) => AutoMovieGeometryMath.atan2(line[i]![2] - z, y - line[i]![1]) * 180 / Math.PI);
    assert.ok(leans.every((lean) => lean > 0), leans.join(" "));
    // Own: 5 degrees within a tenth of the way, some 15 mm. The breast wanes and the notch begins on it, and neither is a corner.
    assert.ok(leans.slice(1).every((lean, i) => Math.abs(lean - leans[i]!) <= 5), leans.join(" "));
  });

  test.each([
    ["throat straight from the notch", "suprasternale", 90], ["nape straight from the back point", "cervicale", -90],
  ] as const)("runs the %s through the neck's own section", (_, level, direction): void => {
    const { form, tube } = original();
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
    const { form } = original();
    assert.ok(form.reach.tip! >= placeOf(form, "cervicale") && form.reach.to > form.reach.tip!);
  });

  test("sinks the trunk to the depth of the join where the head leaves the neck, and on up to the atlas", (): void => {
    const { body, form: { reach: { tip, to } }, tube } = original();
    const deep: number = HUMAN_HEAD_REACH.depth * body.neckCircumference / (2 * Math.PI);
    const [first, leave, end]: number[] = [tip!, tip! + HUMAN_HEAD_REACH.over, to].map((place) => sinkHumanLimb(tube, place, 0));
    assert.equal(first, 0);
    assert.ok(Math.abs(leave! - deep) < CALLIPER, `${leave} for ${deep}`);
    assert.ok(to === HUMAN_HEAD_REACH.end && end! > leave!);
  });

  test("narrows the sides from the shoulders into the neck without widening again", (): void => {
    const { body, form, tube } = original();
    // The shoulders begin at the shoulder points. Below them the arm carries the skin on.
    const sides: number[] = between(tube.placeOf([0, body.acromialHeight, 0])!, form.stations.at(-1)!.place).map((place) =>
      Math.max(...Array.from({ length: 31 }, (_, i) => tube.at(place, 6 * i - 90)[0])));
    let [least, wider]: [number, number] = [Infinity, 0];
    for (const side of sides) [least, wider] = [Math.min(least, side), Math.max(wider, side - least)];
    assert.ok(wider <= CALLIPER, `wider again by ${wider}: ${sides.map((side) => side.toFixed(1)).join(" ")}`);
  });

  test("turns the line of the shoulders up into the neck without a ledge, however low the chin hangs", (): void => {
    const { body, form, tube } = original();
    const [, y, z]: AutoMovieVector3Tuple = tube.at(neckOf(form), 90);
    const chins: readonly number[] = [y + 20, y - 10, y - 40];
    for (const laid of [form, ...chins.map((chin) => layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined, { way: [0, 0, -1], end: [0, chin, z] }))]) {
      // The sides need the whole way up to where the head leaves the neck.
      assert.deepEqual([neckOf(laid), laid.reach.tip], [neckOf(form), form.reach.tip]);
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
      const { shoulder } = laid.form;
      assert.ok(shoulder);
      // The shoulder curve joins the neck at the fitted lateral radius.
      const side = laid.form.stations[indexOf(laid.form, "sideNeck")]!;
      const radius = side.girth.neckCircumference! * laid.body.neckCircumference / (2 * Math.PI);
      assert.ok(Math.abs(shoulder.half - 2 * radius / (1 + side.ratio)) < CALLIPER);
    }
  });

  test("reads the tape on the neck alone as on the whole trunk", (): void => {
    // The trials of the breadth are fitted from the station under suprasternale on.
    const laid: ILaid = original();
    const alone: IHumanLimbTube = prepareHumanLimbTube(
      laid.form, WAY, AHEAD, laid.body, undefined, undefined, true, indexOf(laid.form, "suprasternale") - 1);
    const [part, whole]: [number, number] = [tapeOf({ ...laid, tube: alone }), tapeOf(laid)];
    assert.ok(Math.abs(part - whole) <= 0.5, `${part} for ${whole}`);
  });

  test("leaves the chin its floor and gives the girth to the sides", (): void => {
    const { body, form, tube } = original();
    const place: number = neckOf(form);
    const [, y, z]: AutoMovieVector3Tuple = tube.at(place, 90);
    const [, low, notch]: AutoMovieVector3Tuple = tube.at(placeOf(form, "suprasternale"), 90);
    // The throat runs on from the section to a level floor, so its end lies well over the tape.
    const under = (end: number): IHumanLimbForm => layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined,
      { way: [0, 0, -1], end: [0, y + 0.5 * (y - low), end + 0.5 * (end - notch)] });
    // The proportion of a neck that the chin leaves free stays, wherever its tape lies. The chin sets the height of the tape, and with it the
    // size of the section, so the throat to clear is the one of the same tape.
    const loose: number = prepareHumanLimbTube(under(z + 20), WAY, AHEAD, body, undefined, undefined, true).at(place, 90)[2];
    assert.ok(Math.abs(loose - z) < 5, `${loose} for ${z}`);
    const [free, usual]: IHumanLimbForm.IStation[] = [under(loose + 1), form].map(({ stations }) => stations.find((station) => station.place === place)!);
    assert.equal(free!.ratio, usual!.ratio);
    const { at }: IHumanLimbTube = prepareHumanLimbTube(under(z - 6), WAY, AHEAD, body, undefined, undefined, true);
    const throat: number = at(place, 90)[2];
    assert.ok(throat <= z - 6 + 0.5 + CALLIPER, `${throat} before ${z - 6}`);
  });

  test("has the stated girth round the neck, under a high chin and under a low one", (): void => {
    const { body, form, tube } = original();
    const [, y, z]: AutoMovieVector3Tuple = tube.at(neckOf(form), 90);
    const [, low, notch]: AutoMovieVector3Tuple = tube.at(placeOf(form, "suprasternale"), 90);
    const stated: readonly [number, IHumanLimbForm][] = [[y, form], ...[y + 20, y - 10, y - 20].map((chin): [number, IHumanLimbForm] =>
      [chin, layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined, { way: [0, 0, -1], end: [0, chin, z + 20] })])];
    for (const [chin, laid] of stated) {
      // Behind the jaw the head carries the skin on where the trunk dives, so the trunk is read without its dive.
      const neck: IHumanLimbTube = prepareHumanLimbTube(
        { ...laid, reach: { ...laid.reach, tipDepth: 0 } }, WAY, AHEAD, body, undefined, undefined, true);
      // Independently intersect the base line and the straight throat in the median plane.
      const { back, middle } = tapeHumanNeckBase(neck.at, {
        cervicale: placeOf(laid, "cervicale"), sideNeck: body.sideNeckPointHeight, low: placeOf(laid, "suprasternale"), high: neckOf(laid),
      });
      const slope: number = (middle[1] - back[1]) / (middle[2] - back[2]);
      const throat: number = (neck.at(neckOf(laid), 90)[2] - notch) / (y - low);
      const ring: number = low + (back[1] - low + slope * (notch - back[2])) / (1 - slope * throat);
      const height: number = laid === form ? y : chin - 0.3 * Math.max(0, chin - ring);
      const point: AutoMovieVector3Tuple = [0, height, median(neck, height, 90)];
      const atlas: number = 1370 + (1420 - 1370) / 0.49;
      const limit: number = Math.max(0, AutoMovieGeometryMath.atan2(atlas - height, point[2] + 0.9 * body.neckCircumference / (2 * Math.PI)) * 180 / Math.PI);
      // The planes of a tailor are tried one by one, a degree apart.
      const girth: number = Math.min(...Array.from({ length: 46 }, (_, index) => {
        const degree: number = Math.min(limit, index);
        const normal: AutoMovieVector3Tuple = [0, AutoMovieGeometryMath.cos(degree * Math.PI / 180), AutoMovieGeometryMath.sin(degree * Math.PI / 180)];
        const length = tapeHumanPlane(neck, { point, normal }, neck.placeOf([0, height + point[2] * normal[2] / normal[1], 0])!, 0.08);
        assert.ok(length !== null);
        return length;
      }));
      assert.ok(Math.abs(girth - body.neckCircumference) <= 0.5, `${girth} for ${body.neckCircumference} at ${height}`);
    }
  });

  test.each([315, 316, 317, 318, 319, 320])("a narrow collar of %i mm uses the depth left below the chin", (neckBaseCircumference) => {
    const body = { ...BODY, neckBaseCircumference };
    const floor = { end: [0, 1430, 98], way: [0, -0.5, -1] } satisfies Parameters<typeof layHumanNeckBase>[4];
    const told: string[] = [];
    const form = layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, (measure) => told.push(measure), floor);
    const tube = prepareHumanLimbTube(form, WAY, AHEAD, body, undefined, undefined, true);
    assert.deepEqual(told, []);
    const length = tapeOf({ body, form, tube, told });
    assert.ok(Math.abs(length - neckBaseCircumference) <= 0.5, String(length));
    const at = neckOf(form);
    const side = placeOf(form, "sideNeck");
    assert.ok(tube.at(at, 0)[0] <= tube.at(side, 0)[0]);
    assert.ok(tube.at(at, 90)[2] < floor.end[2]);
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

  test("warms neck trials and estimates chin-clearing ratio in closed form with bounded fit rounds", (): void => {
    const { body, form, tube } = original();
    const place: number = neckOf(form);
    const [, y, z]: AutoMovieVector3Tuple = tube.at(place, 90);
    const [, low, notch]: AutoMovieVector3Tuple = tube.at(placeOf(form, "suprasternale"), 90);
    const end: number = z - 6;
    const floor = { way: [0, 0, -1] as AutoMovieVector3Tuple, end: [0, y + 0.5 * (y - low), end + 0.5 * (end - notch)] as AutoMovieVector3Tuple };
    const effort: layHumanNeckBase.IEffort = { stands: 0, skins: 0, rounds: 0 };
    const laid: IHumanLimbForm = layHumanNeckBase(HUMAN_TRUNK_FORM, WAY, body, undefined, floor, undefined, undefined, effort);
    const throat: number = prepareHumanLimbTube(laid, WAY, AHEAD, body, undefined, undefined, true).at(place, 90)[2];
    assert.ok(throat <= end + 0.5 + CALLIPER, `${throat} before ${end}`);
    // Closed-form ellipse estimate resolves clearChin on the first try (<= 2 stands per size) instead of 5-10 cold Illinois stands per size.
    assert.ok(effort.stands <= 2 * effort.skins, `stands=${effort.stands}, skins=${effort.skins}`);
    // Warm-starting rest across neck trials keeps total fit rounds well below cold fits (~10-15 rounds per trial).
    assert.ok(effort.rounds <= 7 * (effort.stands + effort.skins), `rounds=${effort.rounds} over ${effort.stands + effort.skins} fits`);
  });
});
