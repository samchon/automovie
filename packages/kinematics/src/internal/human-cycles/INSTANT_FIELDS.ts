/**
 * The fields of the human motion contracts that hold the name of an instant.
 *
 * A repeated clock renames an instant only in these fields. Elsewhere the same
 * string can be a side, a site or a posture. `first` is left out, since it names
 * a side in a step and an instant only in the separating zip, which runs once.
 */
export const INSTANT_FIELDS: ReadonlySet<string> = new Set([
  "apex", "approach", "arrival", "arrived", "at",
  "back",
  "clear", "closed", "contact", "crossed", "crossing",
  "decisive", "deepest", "driveStart",
  "end", "extraction",
  "finish", "folded", "forward",
  "hold", "holdEnd",
  "leadContact", "leadToeOff", "leave", "lifted", "lowest",
  "offset", "onset", "open", "opening", "opens",
  "palms", "part", "peak", "placed", "point", "prepares",
  "reach", "ready", "recover", "relax", "release", "risen", "rolled",
  "seatContact", "seatOff", "seated", "second", "set", "settled", "standing", "start", "step", "stepped",
  "strideFor", "switchAt",
  "throughTime", "time", "times", "touch", "trailContact", "trailToeOff", "transfer", "travel", "tucked",
  "upright",
  "windupTime",
]);
