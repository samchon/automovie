import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic, IAutoMovieHumanBodyMeasures, IAutoMovieHumanFingerGirths, IAutoMovieHumanPair,
} from "@automovie/interface";

import type { IHumanSkinForms } from "../IHumanSkinForms";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { matchHumanSides } from "../matchHumanSides";
import { nameHumanRightParts } from "../nameHumanRightParts";
import { reflectHumanJoints } from "../reflectHumanJoints";
import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanTrunk } from "./IHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { selectHumanLimbs } from "./selectHumanLimbs";

type ISketch = AutoMovieGeometryLoftAssembly.ISketch;

/**
 * Draw the trunk, an arm with its hand and a leg with its foot of one person from
 * the girths, and join them and the head.
 *
 * The trunk, the arm and the leg are whole bodies that lie in each other. Each has
 * its own skin up to where it dives under the other, and their join rounds the
 * line where they cross. The hip is one section of both: at the seat the thighs are
 * the halves of the trunk, and below it the trunk is only the floor between them.
 *
 * Every limb is drawn as a left one. Where the joints of the right side are no
 * reflections of the left ones, or its fingers have other girths, its limbs are drawn once more in the mirror.
 *
 * @param joints Joints of the person, in millimetres: left, up and forward. `leftShoulder` is the clavicle's joint with the breastbone.
 * @param trunk The trunk's form as `layHumanTrunk` lays it on the person.
 * @param head The head on the person.
 * @param notes Takes what the body does not reach.
 * @param fingers The girths that were taken of single fingers.
 * @returns All parts by name, with a right limb that differs as `<name>.right`. The root of the head lies on the trunk's skin.
 */
export function sketchHumanBody(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, body: Pick<IAutoMovieHumanBodyMeasures,
    HumanLimbTape | "acrossBackShoulderWidth" | "biacromialBreadth" | "cervicaleForward" | "cervicaleHeight" | "elbowBreadth" | "stature">
    & Partial<Pick<IAutoMovieHumanBodyMeasures, "sex" | "calfHeight" | "inseam" | "midpatellaHeight" | "axillaHeight" | "acromialHeight" | "bideltoidBreadth" | "waistHeight" | "backNeckToWaist" | "glutealFurrowHeight" | "wristSkinBreadth" | "wristDepth" | "thumbBreadth" | "heelBreadth">>,
  trunk: IHumanTrunk, head: ISketch, notes: IAutoMovieConstructionDiagnostic[] = [], fingers: IAutoMovieHumanPair<IAutoMovieHumanFingerGirths> = { left: {}, right: {} },
  forms?: Omit<IHumanSkinForms, "head" | "ear">,
  rightForms?: Omit<IHumanSkinForms, "head" | "ear">,
): Readonly<Record<string, IHumanSkinSketch>> {
  const draw: ReturnType<typeof prepareHumanBodyDrawing> = prepareHumanBodyDrawing(body);
  // Joints that match their reflection serve both sides.
  const reflected = reflectHumanJoints(joints);
  const independentFingers = !matchHumanSides(fingers.left, fingers.right, "authored");
  const mirror = reflected ?? (rightForms || independentFingers ? joints : null);
  /** Each side with the notes on its limbs. */
  const sides = [joints, ...(mirror ? [mirror] : [])].map((own, index) => ({
    own,
    drawing: index ? rightForms ?? forms : forms,
  }));
  // An independent hand changes neither hip. A different foot does not
  // change the arm. Keep both named drawings and their findings in order.
  const separate = selectHumanLimbs(joints, reflected, independentFingers, forms, rightForms);
  const first = [sides[0]!];
  const lower = separate.leg ? sides : first;
  const upper = separate.arm ? sides : first;
  const legNotes: IAutoMovieConstructionDiagnostic[][] = lower.map(() => []);
  const legs = lower.map(({ own, drawing }, side) => draw.leg(trunk, own, legNotes[side]!, drawing));
  const armNotes: IAutoMovieConstructionDiagnostic[][] = upper.map(() => []);
  const arms = upper.map(({ own, drawing }, side) => draw.arm(own, armNotes[side]!, drawing));
  draw.shoulders(trunk, arms, notes);
  // A single drawing serves both sides, even when the part it carries has two.
  const onSide = <T>(parts: readonly T[], side: number): T => parts[parts.length === 1 ? 0 : side]!;
  const hands = (separate.hand ? sides : first).map(({ own, drawing }, side) =>
    draw.hand(onSide(arms, side), own, side ? fingers.right : fingers.left, drawing));
  const feet = (separate.foot ? sides : first).map(({ own, drawing }, side) =>
    draw.foot(onSide(legs, side), own, drawing));
  const torso: ISketch = draw.torso(trunk, legs[0], legs[1]);
  const limbs = sides.map((_, side) => {
    const hand = onSide(hands, side);
    const foot = onSide(feet, side);
    const told = [...onSide(armNotes, side), ...onSide(legNotes, side), ...hand.told, ...foot.told];
    notes.push(...told.map((note) => (side ? { ...note, node: `${note.node}.right` } : note)));
    return { arm: hand.arm, leg: foot.leg, ...hand.digits, ...foot.parts };
  });
  draw.back(torso, notes);
  return {
    trunk: torso,
    head: draw.head(trunk.tube, head),
    ...limbs[0], ...(limbs[1] && nameHumanRightParts(limbs[1])),
  };
}
