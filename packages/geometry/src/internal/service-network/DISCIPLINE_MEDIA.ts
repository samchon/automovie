import type {
  AutoMovieServiceDiscipline,
  AutoMovieServiceMedium,
} from "@automovie/interface";

/**
 * Which media each discipline is allowed to carry.
 *
 * `other` sits in every row on purpose: it is the escape a production carrying
 * medical gas, vacuum or compressed air takes, and it opts out of the unit
 * check with it rather than forcing this table to grow before the production
 * can be authored at all.
 */
export const DISCIPLINE_MEDIA: Record<
  AutoMovieServiceDiscipline,
  readonly AutoMovieServiceMedium[]
> = {
  plumbing: ["cold-water", "hot-water", "other"],
  drainage: ["waste-water", "vent-air", "other"],
  electrical: ["electric-power", "other"],
  data: ["data-signal", "other"],
  hvac: ["supply-air", "return-air", "exhaust-air", "other"],
  fire: ["fire-water", "control-signal", "other"],
  control: ["control-signal", "other"],
};
