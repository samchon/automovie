import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "../shared-topology/findRowByPlace";
import { sampleSketchGrid } from "../shared-topology/sampleSketchGrid";
import { sampleSketchStation } from "../shared-topology/sampleSketchStation";
import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import { HUMAN_DIGIT_TURNS } from "./HUMAN_DIGIT_TURNS";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { drawHumanDigit } from "./drawHumanDigit";
import { drawHumanNail } from "./drawHumanNail";
import { layHumanDigit } from "./layHumanDigit";
import { layHumanNail } from "./layHumanNail";
import { partHumanToes } from "./partHumanToes";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";
import { readHumanDigitSkin } from "./readHumanDigitSkin";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { standHumanTube } from "./standHumanTube";

const UP: AutoMovieVector3Tuple = [0, 1, 0];
/** Columns and rings that the shared mesh lays round and along a digit, and where it leaves the hand or the foot. */
const COLUMNS: number = 16;
const FINGER = { rings: 10, exit: 1.45 } as const;
const TOE = { rings: 7, exit: 1.45 } as const;

interface IDigit {
  readonly name: string;
  readonly form: IHumanDigitForm;
  readonly tube: IHumanLimbTube;
  readonly detail: number;
  /** The same digit out of the whole hand or foot. */
  readonly whole: IHumanSkinSketch;
  readonly mesh: { readonly rings: number; readonly exit: number };
}

/** The digits of the left hand and foot, raised out of the same palm and sole as in the whole figure. */
function digitsOf(name: "averageWoman" | "averageMan"): readonly IDigit[] {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const joints = humanCanonicalJointsOf(params);
  const body = humanBodyAnatomyResolve(params);
  const { palm, digits } = sketchHumanHand(joints, body, []);
  const [wrist, middle, index, little] = ["leftHand", "leftMiddleProximal", "leftIndexProximal", "leftLittleProximal"]
    .map((joint) => joints[joint]!);
  const back = AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(index!, little!), AutoMovieGeometrySolidVector.sub(middle!, wrist!));
  const handScale = Math.min(1.2, Math.max(0.7, body.handCircumference / 186));
  const fingers = Object.entries(HUMAN_FINGER_FORMS).map(([finger, form]): IDigit => ({
    name: finger, form, detail: HUMAN_DIGIT_DETAIL * handScale, whole: digits[finger]!,
    tube: raiseHumanDigit(prepareHumanLimbTube(form.skin, ...layHumanDigit(form, joints, back), body), palm),
    mesh: finger === "thumb" ? { ...FINGER, exit: 1.15 } : FINGER,
  }));
  const { sole, parts } = sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, []);
  const footScale = Math.min(1.2, Math.max(0.7, body.ballOfFootCircumference / 224));
  const bones = { ...joints, leftCalcaneus: sole.frame(0).origin };
  const forms = Object.entries(HUMAN_TOE_FORMS);
  const toes = partHumanToes(forms.map(([, form]) => {
    const raw = prepareHumanLimbTube(form.skin, ...layHumanDigit(form, bones, UP), body);
    return standHumanTube(raw, [raw.frame(1).origin, raw.frame(raw.reach.to).origin], "end");
  }), { scale: footScale });
  return [...fingers, ...forms.map(([toe, form], i): IDigit => ({
    name: toe, form, detail: HUMAN_DIGIT_DETAIL * footScale, whole: parts[toe]!,
    tube: raiseHumanDigit(toes[i]!, sole), mesh: TOE,
  }))];
}

/** Count the skin points that a piece of work reads. */
function countReads(tube: IHumanLimbTube, work: (counted: IHumanLimbTube) => void): number {
  let reads: number = 0;
  work({ ...tube, at: (place, turn) => {
    ++reads;
    return tube.at(place, turn);
  } });
  return reads;
}

describe.each(["averageWoman", "averageMan"] as const)("a single point of the digits of %s", (person): void => {
  let drawn: readonly IDigit[] | undefined;
  afterAll((): void => {
    drawn = undefined;
  });
  const digits = (): readonly IDigit[] => (drawn ??= digitsOf(person));
  const readerOf = ({ form, tube, detail, whole }: IDigit, counted: IHumanLimbTube = tube) => readHumanDigitSkin(
    counted, layHumanNail(form, counted), [whole.places![0]!, whole.places!.at(-1)!],
    2.2 * Math.min(1, detail / HUMAN_DIGIT_DETAIL),
  );

  test("is the same alone as in the rows of the whole hand and foot", (): void => {
    for (const digit of digits()) {
      const { name, whole } = digit;
      const { at } = readerOf(digit);
      const count: number = whole.rows.length * HUMAN_DIGIT_TURNS.length;
      // Seven has no divisor in common with the 48 bearings, so every bearing is read.
      for (let i: number = 0; i < count; i += 7) {
        const [row, k] = [Math.floor(i / HUMAN_DIGIT_TURNS.length), i % HUMAN_DIGIT_TURNS.length];
        assert.deepEqual(at(whole.places![row]!, HUMAN_DIGIT_TURNS[k]!), whole.rows[row]![k], `${name} ${row} ${k}`);
      }
    }
  });

  test("needs fewer reads for the rings of the mesh than the rows of the whole digit", async ({ annotate }) => {
    const table: string[] = [];
    for (const digit of digits()) {
      const { name, form, tube, detail, whole, mesh } = digit;
      const places = whole.places!;
      const last: number = whole.rows.length - 1;
      const base: number = Math.min(last - 2, findRowByPlace(places, mesh.exit));
      const offsets: number[] = [];
      const moved: number[] = [];
      const plain = readerOf(digit);
      const other: number = Math.min(plain.places.length - 3, findRowByPlace(plain.places, mesh.exit));
      for (let i: number = 1; i <= mesh.rings; ++i) for (let k: number = 0; k < COLUMNS; ++k) {
        // Half way between two bearings the chord of the drawn row lies deepest.
        const column: number = 3 * k + 0.5;
        const row: number = base + i / mesh.rings * (last - base);
        const chord = sampleSketchGrid(whole, row, column);
        const turn: number = 7.5 * column;
        offsets.push(AutoMovieGeometrySolidVector.distance(chord, plain.at(sampleSketchStation(places, row), turn)));
        const spread: number = other + i / mesh.rings * (plain.places.length - 1 - other);
        moved.push(AutoMovieGeometrySolidVector.distance(chord, plain.at(sampleSketchStation(plain.places, spread), turn)));
      }
      const all: number = countReads(tube, (counted) => drawHumanDigit(form, counted, detail));
      const single: number = countReads(tube, (counted) => {
        const nail = layHumanNail(form, counted);
        drawHumanNail(nail, counted, detail / 2);
        const { places: spaced, at } = readerOf(digit, counted);
        const start: number = Math.min(spaced.length - 3, findRowByPlace(spaced, mesh.exit));
        for (let i: number = 0; i <= mesh.rings; ++i) {
          const place: number = sampleSketchStation(spaced, start + i / mesh.rings * (spaced.length - 1 - start));
          // The mesh aligns its columns on the first ring and centres the nail on those beside it, so these need every bearing.
          const share: number = i / mesh.rings;
          const turns: number = i === 0 || (share >= 0.62 && share <= 0.98) ? HUMAN_DIGIT_TURNS.length : COLUMNS;
          for (let k: number = 0; k < turns; ++k) at(place, 360 * k / turns);
        }
      });
      const mean = (values: readonly number[]): number => values.reduce((sum, one) => sum + one, 0) / values.length;
      table.push(`${name}: off the skin ${Math.max(...offsets).toFixed(4)} most ${mean(offsets).toFixed(4)} mean, `
        + `respaced ${Math.max(...moved).toFixed(3)} most ${mean(moved).toFixed(3)} mean mm, reads ${all} to ${single}`);
      assert.ok(single < all, table.at(-1));
    }
    // The distances belong to the chords of the drawn rows. The points themselves lie on the skin.
    await annotate(table.join("\n"));
  });
});
