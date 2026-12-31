import { AutoMovieGeometrySolidVector } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { projectHumanRelief } from "./projectHumanRelief";

/**
 * Trace the lower edge of the rib cage and the umbilical pit.
 *
 * The broad muscle and fat envelopes are already on the trunk. ESTIMATE
 * the exposed edge at a quarter of the costal relief, rising medially
 * through one angular width between waist and underbust. The central pit
 * occupies the inner half of the navel and sinks one fifth of its chord.
 * Both limits follow the carried form when a tape changes height.
 */
export function sketchHumanTrunkRelief(
  torso: Pick<IHumanSkinSketch, "profile">, breadth: number, separate: boolean, form: IHumanLimbForm,
): Readonly<Record<string, IHumanSkinSketch>> {
  const host = torso.profile!;
  const rib = form.swellings.costalArch ?? HUMAN_TRUNK_FORM.swellings.costalArch!;
  const pit = form.swellings.navel ?? HUMAN_TRUNK_FORM.swellings.navel!;
  const waist: number = form.hip?.waist ?? HUMAN_TRUNK_FORM.hip!.waist;
  const under: number = form.stations.find(({ girth }) => girth.underbustCircumference === 1)?.place
    ?? rib.place + rib.below;
  const span: readonly [number, number] = waist < rib.place && rib.place < under
    ? [Math.max(waist, rib.place - rib.above), Math.min(under, rib.place + rib.below)]
    : [rib.place - rib.above, rib.place + rib.below];
  const margin = (right: boolean): IHumanSkinSketch => projectHumanRelief(
    host, [span[0], span[1], rib.place], rib.direction, rib.width / 2, breadth * rib.height / 4, rib.width, right,
  );
  const width: number = pit.width / 2;
  const chord: number = AutoMovieGeometrySolidVector.distance(host.at(pit.place, pit.direction - width), host.at(pit.place, pit.direction + width));
  return {
    costalMargin: margin(false),
    ...(separate && { "costalMargin.right": margin(true) }),
    umbilicus: projectHumanRelief(host, [pit.place - pit.above / 2, pit.place + pit.below / 2, pit.place],
      pit.direction, width, -chord / 5),
  };
}
