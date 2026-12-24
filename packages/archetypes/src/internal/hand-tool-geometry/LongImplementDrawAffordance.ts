/**
 * The affordance ids:
 *
 * - `shaft`: the shaft, a bar both hands hold at sites along it.
 * - `grip`: a shovel's D grip at its top, held from above; a fishing rod's grip
 *   at its butt, taken from `-Z`; one hand at the middle of an axe's handle.
 * - `upperGrip`, `lowerGrip`: a broom's or mop's two hand places on its shaft,
 *   at the heights its author gives.
 * - `face`: the working side of the head, facing down onto the floor or the
 *   ground; an axe's edge, facing `+Z`, its `+X` along the edge; a rammer
 *   head's or a handspike's lower end, facing down; a worm's point, `+Y` down
 *   along the tool.
 * - `tip`: a fishing rod's end, or a sponge's, `+Y` along it.
 * - `release`: a sling's release knot, held between the thumb and the first
 *   finger and let go to throw; its `grip` is the finger loop.
 * - `pouch`: a sling's pouch a stone sits in, facing up.
 * - `spur`: an atlatl's hook, whose groove takes the dart's butt, facing back
 *   along the shaft; its `grip` is the handle at the butt.
 * - `step`: the tread over a shovel's blade, where a foot drives it, facing up.
 * - `tilt`, `roll`: the two hinges of a mop's pad, about `X` and about `Z`.
 * - `edge`, `strike`: an axe's edge again, where it cuts and where it strikes.
 * - `point`: the floor point under an axe's head, facing down.
 * - `rammer`, `sponge`: a sponge and rammer's two heads by name, each facing
 *   out of its end: the rammer head at the lower end (as its `face`) and the
 *   sponge at the upper (as its `tip`), which a gun crew's drill reads.
 */
export type LongImplementDrawAffordance =
  | "shaft"
  | "grip"
  | "face"
  | "step"
  | "tilt"
  | "roll"
  | "point"
  | "edge"
  | "strike"
  | "tip"
  | "release"
  | "pouch"
  | "spur"
  | "upperGrip"
  | "lowerGrip"
  | "sponge"
  | "rammer";
