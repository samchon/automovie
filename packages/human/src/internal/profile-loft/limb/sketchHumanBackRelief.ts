import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { projectHumanRelief } from "./projectHumanRelief";

const centre = HUMAN_TRUNK_FORM.swellings.spinalFurrow!.place;
const toWaist = 0.25 / (centre - HUMAN_TRUNK_FORM.hip!.waist);
const toRibs = 0.16 / (HUMAN_TRUNK_FORM.stations.find(({ girth }) => girth.underbustCircumference === 1)!.place - centre);

/**
 * The lower blade turns into the posterior axillary fold above the chest
 * tape. The longitudinal furrow runs between the lumbar erectors. Locate
 * both on the fitted trunk.
 *
 * @reference HUMAN_TRUNK_FORM scapula and spinalFurrow for the anatomical
 *   directions, spans, bone breadth and thickness of the back.
 */
export function sketchHumanBackRelief(
  trunk: Pick<IHumanSkinSketch, "profile">, breadth: number, separate: boolean,
  form: IHumanLimbForm = HUMAN_TRUNK_FORM,
): Readonly<Record<string, IHumanSkinSketch>> {
  const host = trunk.profile!;
  const blade = form.swellings.scapula ?? HUMAN_TRUNK_FORM.swellings.scapula!;
  const furrow = form.swellings.spinalFurrow ?? HUMAN_TRUNK_FORM.swellings.spinalFurrow!;
  // ESTIMATE. The profile includes the broad tissue over each blade.
  // Its thin medial ridge projects a quarter of the underlying bone
  // relief. Keep the groove within the span between waist and ribs.
  const scapula = (right: boolean): IHumanSkinSketch => projectHumanRelief(host,
    [blade.place - blade.above, blade.place + blade.below, blade.place], blade.direction, blade.width,
    0.25 * blade.height * breadth, 0, right, 0.12 * breadth);
  // Keep both poles between the carried waist and rib tapes. The
  // original offsets are fractions of these intervals in the form.
  const waist = form.hip?.waist;
  const ribs = form.stations.find(({ girth }) => girth.underbustCircumference === 1)?.place;
  const low = waist !== undefined && waist < furrow.place
    ? furrow.place - (furrow.place - waist) * toWaist : furrow.place - 0.25;
  const high = ribs !== undefined && ribs > furrow.place
    ? furrow.place + (ribs - furrow.place) * toRibs : furrow.place + 0.16;
  return {
    scapula: scapula(false),
    ...(separate && { "scapula.right": scapula(true) }),
    spinalGroove: projectHumanRelief(host, [low, high, furrow.place],
      furrow.direction, furrow.width / 2, -0.004 * breadth, 0, false, 0.05 * breadth),
  };
}
