import type { AutoMovieArchetypeFireExtinguisher } from "../../../../templates/props/AutoMovieArchetypeFireExtinguisher";
import { kindsOf } from "../authored-measures/kindsOf";

export const FIRE_EXTINGUISHER_KINDS: readonly AutoMovieArchetypeFireExtinguisher.Kind[] = kindsOf<AutoMovieArchetypeFireExtinguisher.Kind>({
  lb2_5: true,
  lb5: true,
  lb10: true,
  lb10Short: true,
  lb20: true,
  lb30: true,
  specimen: true,
});
