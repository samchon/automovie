import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeStageFittedCarrier } from "../../props/equipment/AutoMovieArchetypeStageFittedCarrier";
import type { IStageFittedCarrierEnvelope } from "./IStageFittedCarrierEnvelope";
import { STAGE_FITTED_CARRIER_GAP } from "./STAGE_FITTED_CARRIER_GAP";
import { invalidEnvelopeStageFittedCarrier } from "./invalidEnvelopeStageFittedCarrier";

/**
 * Read the admitted padded silhouette's centred cap, shaft and crossguard.
 */
export function envelopeStageFittedCarrier(
  display: AutoMovieArchetypeStageFittedCarrier.IParams["display"],
): IStageFittedCarrierEnvelope {
  function part(id: string): IAutoMovieModelPart | undefined {
    return display.parts.find(
      (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
    );
  }
  const cap: IAutoMovieModelPart | undefined = part("endCap");
  const shaft: IAutoMovieModelPart | undefined = part("shaft");
  const guard: IAutoMovieModelPart | undefined = part("guard");
  if (
    cap?.geometry.type !== "primitive" ||
    cap.geometry.shape.type !== "sphere" ||
    shaft?.geometry.type !== "primitive" ||
    shaft.geometry.shape.type !== "cylinder" ||
    guard?.geometry.type !== "primitive" ||
    guard.geometry.shape.type !== "capsule" ||
    cap.transform === null ||
    shaft.transform === null ||
    guard.transform === null
  )
    throw invalidEnvelopeStageFittedCarrier(display.id);
  const tip: number = cap.transform.translation.y + cap.geometry.shape.radius;
  const guardTop: number =
    guard.transform.translation.y + guard.geometry.shape.radius;
  const radius: number = Math.max(
    cap.geometry.shape.radius,
    shaft.geometry.shape.radius,
  );
  if (
    tip <= 0 ||
    guardTop <= 0 ||
    radius <= 0 ||
    tip - guardTop <= STAGE_FITTED_CARRIER_GAP
  )
    throw invalidEnvelopeStageFittedCarrier(display.id);
  return { tip, guardTop, radius };
}
