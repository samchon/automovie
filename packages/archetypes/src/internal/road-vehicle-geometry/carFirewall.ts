import { CAR_RECIPE_DOOR_LEAD } from "./CAR_RECIPE_DOOR_LEAD";
import { CAR_RECIPE_PARTITION_SEAT } from "./CAR_RECIPE_PARTITION_SEAT";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import type { ICarBodyLayout } from "./ICarBodyLayout";

/** Only the short van cab needs extra space for the depressed pedal. */
export function carFirewall(
  kind: ICarBodyLayout["kind"],
  door: number,
): number {
  return door + CAR_RECIPE_DOOR_LEAD +
    (kind === "van" ? CAR_RECIPE_PARTITION_SEAT - CAR_RECIPE_PILLAR_SGRP : 0);
}
