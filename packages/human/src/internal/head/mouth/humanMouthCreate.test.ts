import type {
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanDentition,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { prepareHumanFeatures } from "../../profile-loft/face/prepareHumanFeatures";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { humanHeadAnatomyResolve } from "../head-anatomy/humanHeadAnatomyResolve";
import { sketchHumanMouthSac } from "../mouth-construction/sketchHumanMouthSac";
import { humanMouthContactAt } from "./humanMouthContactAt";
import { humanMouthCreate } from "./humanMouthCreate";

function mouth(
  dentition?: IAutoMovieHumanDentition, gonion: number = 0, notes?: IAutoMovieConstructionDiagnostic[],
  contact: (share: number) => number = () => 1508,
  features?: ReturnType<typeof prepareHumanFeatures>,
): IAutoMovieHumanOralAnatomy {
  return humanMouthCreate({
    stomion: 1508, width: 25, upper: 8, lower: 10, subnasale: 1528, menton: [85, 1453], cervical: [55, 1453],
    sex: 1, accuracy: 1e-4, gonion, jaw: [10, 1528], contact, front: (y) => (y === 1508 ? 100 : 101),
    ...(dentition && { dentition }),
  }, notes, features).mouth;
}
function tooth({ teeth }: IAutoMovieHumanOralAnatomy, name: string): IAutoMovieHumanToothPlacement {
  const found: IAutoMovieHumanToothPlacement | undefined = teeth.find((entry) => entry.name === name);
  assert.ok(found, name);
  return found;
}
const edge = ({ neck, axis, crown }: IAutoMovieHumanToothPlacement): number => neck[1] + axis[1] * crown.height;

test("the upper incisors stand below the resting lip by the person's own display", (): void => {
  for (const incisorDisplay of [0.5, 3.4, 6])
    assert.ok(Math.abs(1508 - incisorDisplay - edge(tooth(mouth({ incisorDisplay }), "upper.right.centralIncisor"))) < 0.05);
});

test("an overbite that the crowns cannot take is named with the one they show", (): void => {
  const told = (overbite: number): readonly string[] => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    mouth({ overbite, overjet: 0 }, 0, notes);
    return notes.map(({ contract }) => contract);
  };
  // Without a way between them, edges that overlap by 6 mm run into each other.
  assert.deepEqual(told(6), ["the overbite that was asked for"]);
});

test("a jaw whose angle lies ahead of the molars shortens the tongue and says so", (): void => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const crowded: IAutoMovieHumanOralAnatomy = mouth(undefined, 95, notes);
  assert.equal(crowded.tongue.back, tooth(crowded, "lower.right.firstMolar").neck[0]);
  assert.ok(crowded.tongue.tip > crowded.tongue.back);
  assert.deepEqual(notes.map(({ contract }) => contract), ["the angle of the jaw lies behind the molars"]);
  const usual: IAutoMovieConstructionDiagnostic[] = [];
  mouth(undefined, 0, usual);
  assert.deepEqual(usual, []);
});

test("a wider arch and a higher palate follow their own measures", (): void => {
  const [narrow, wide]: IAutoMovieHumanOralAnatomy[] = [47, 58].map((intermolarWidth) => mouth({ intermolarWidth }));
  const half = (side: IAutoMovieHumanOralAnatomy): number => tooth(side, "upper.right.firstMolar").neck[2];
  assert.ok(half(wide!) - half(narrow!) > 3);
  assert.ok(mouth({ palatalIndex: 0.55 }).palate[1] > mouth({ palatalIndex: 0.4 }).palate[1] + 5);
});

test("a larger overjet sets the lower incisors back and leaves the upper ones", (): void => {
  const [usual, deep] = [mouth({ overjet: 3 }), mouth({ overjet: 6 })];
  assert.deepEqual(tooth(deep, "upper.right.canine"), tooth(usual, "upper.right.canine"));
  const back: number = tooth(usual, "lower.right.centralIncisor").neck[0] - tooth(deep, "lower.right.centralIncisor").neck[0];
  // The jaw also turns until the molars meet, which adds to the way of a tooth's neck.
  assert.ok(back > 3 && back < 3.3, String(back));
});

test("one measured crown changes no other crown's size", (): void => {
  const [usual, own] = [mouth(), mouth({ upper: { canine: { height: 13 } } })];
  assert.equal(tooth(own, "upper.left.canine").crown.height, 13);
  assert.equal(tooth(own, "upper.left.lateralIncisor").crown.height, tooth(usual, "upper.left.lateralIncisor").crown.height);
  assert.equal(tooth(own, "lower.left.canine").crown.height, tooth(usual, "lower.left.canine").crown.height);
});

test("a side has its own crowns and a lost tooth keeps the places of the others", (): void => {
  const [usual, own] = [mouth(), mouth({ left: { upper: { canine: { height: 13 } } }, missing: ["lower.left.canine"] })];
  assert.equal(tooth(own, "upper.left.canine").crown.height, 13);
  assert.deepEqual(tooth(own, "upper.right.canine"), tooth(usual, "upper.right.canine"));
  assert.equal(tooth(own, "lower.left.canine").crown.missing, true);
  assert.deepEqual(tooth(own, "lower.left.firstPremolar").neck, tooth(usual, "lower.left.firstPremolar").neck);
});

test("a deciduous dentition builds 20 primary teeth, monotonic cavity sections, a valid sac, and premolar findings", (): void => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const primary: IAutoMovieHumanOralAnatomy = mouth({
    set: "deciduous",
    upper: { firstPremolar: { width: 7 } },
    missing: ["lower.left.secondPremolar"],
  }, 0, notes);
  assert.equal(primary.teeth.length, 20);
  assert.equal(primary.teeth.some(({ crown }) => crown.kind === "premolar"), false);
  assert.ok(Math.abs(tooth(primary, "upper.left.firstMolar").neck[2]) < Math.abs(tooth(mouth(), "upper.left.firstMolar").neck[2]));
  assert.equal(primary.cavity.length, 4);
  for (let i: number = 1; i < primary.cavity.length; ++i)
    assert.ok(primary.cavity[i]!.x < primary.cavity[i - 1]!.x, `cavity[${i}].x must be strictly behind cavity[${i - 1}].x`);
  const sac = sketchHumanMouthSac(primary, 0.1);
  assert.ok(sac.rows.length > 0 && sac.rows.every((row) => row.length > 0));
  assert.deepEqual(
    notes.map(({ node }) => node),
    ["mouth.dentition.upper.firstPremolar", "mouth.dentition.missing"],
  );
});

test("a stated upper lip thickness sets the upper incisors that far behind the labrale", (): void => {
  const thin: IAutoMovieHumanOralAnatomy = mouth({ upperLipThickness: 8 });
  const thick: IAutoMovieHumanOralAnatomy = mouth({ upperLipThickness: 16 });
  const shift: number =
    tooth(thin, "upper.right.centralIncisor").neck[0] -
    tooth(thick, "upper.right.centralIncisor").neck[0];
  assert.ok(Math.abs(shift - 8) < 0.05, String(shift));
});


test("a curved lip seam reads every share once and reports a remaining midpoint error", (): void => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const reads = new Set<number>();
  function sample(share: number): number {
    assert.ok(!reads.has(share));
    reads.add(share);
    return 100 - 4 * share * share;
  }
  const measured = mouth(undefined, 0, notes, sample);
  assert.equal(reads.size, 17);
  assert.equal(measured.contact.length, 9);
  for (const side of [-1, 1]) {
    assert.equal(humanMouthContactAt(measured, side * 12.5), 99);
    assert.equal(humanMouthContactAt(measured, side * 25), 96);
  }
  assert.equal(notes.length, 0);
  reads.clear();
  const broken = mouth(undefined, 0, notes, (share) => {
    sample(share);
    return share === 0 ? 1508 : 1507;
  });
  assert.equal(reads.size, 513);
  assert.equal(broken.contact.length, 257);
  assert.deepEqual(notes.map(({ node }) => node), ["mouth.contact"]);
  assert.match(notes[0]!.detail, /0\.5 mm/);
});

test("the tongue keeps its measured widths when a replacement leaves no room for mucosa", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const features = prepareHumanFeatures([{ region: "tongue", factory: "narrow", revision: "one" }], {
    features: { narrow: {
      region: "tongue", revision: "one",
      prepare({ anatomical }) {
        const own = anatomical();
        const margin = structuredClone(own.margin);
        margin[1]![1] = 1;
        return { ...own, margin };
      },
    } },
  }, humanCanonicalJointsOf(params), body, humanHeadAnatomyResolve(params, body), 0.1, notes);
  const measured = mouth();
  const restored = mouth(undefined, 0, notes, undefined, features);
  assert.deepEqual(restored.tongue, measured.tongue);
  assert.deepEqual(notes.map(({ node }) => node), ["tongue"]);
  assert.deepEqual(mouth().tongue, measured.tongue);
});
