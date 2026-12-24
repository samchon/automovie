import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionBranch } from "../motion/command/movement/IAutoMovieMotionBranch";
import type { IAutoMovieRigStrength } from "../rig/IAutoMovieRigStrength";
import type { IAutoMovieRigSurfaceLine } from "../rig/IAutoMovieRigSurfaceLine";
import type { IAutoMovieRigSurfacePatch } from "../rig/IAutoMovieRigSurfacePatch";
import type { IAutoMovieRigSurfacePoint } from "../rig/IAutoMovieRigSurfacePoint";
import type { IAutoMovieDirections } from "../staging/term/IAutoMovieDirections";
import type { AutoMovieModelJointKind } from "./AutoMovieModelJointKind";
import type { IAutoMovieAffordanceCoupling } from "./IAutoMovieAffordanceCoupling";

/**
 * A place of a compiled model that others touch, or a joint that moves its parts.
 *
 * It states where it lies, how large it is and what it bears. What touches it, and
 * how, is the matter of a motion, so any body whose own surface fits may use it: a
 * hand, a jaw, a hook or another object.
 */
export interface IAutoMovieAffordance<Id extends string = string> {
  /** Stable id, unique within the model; action targets cite it by this. */
  id: Id;

  /**
   * What moves, when this is a joint. Absent, it is a place, and offers what its
   * `surface` and its `holds` say.
   */
  kind?: AutoMovieModelJointKind;

  /**
   * The contact frame in model-local space: `translation` is the contact point,
   * `rotation` orients it with `+Y` out of the face or the mouth.
   * Seating aligns two frames coincident.
   *
   * A `surface` showing a picture, sign or label lies on the outer surface; a
   * reader on its `+Y` side sees local `+X` to the right and local `-Z` toward
   * the top.
   */
  frame: IAutoMovieTransform;

  /**
   * The surface at which it touches, in `surfaceFrame` with `+Y` outward. The rig
   * takes it as it is. Absent, it is a patch of `extent` or `outline`, else the
   * face that the carrying part has in the plane of the contact, else a point; a
   * warning names a contact that comes to the last two.
   */
  surface?: IAutoMovieRigSurfacePoint | IAutoMovieRigSurfaceLine | IAutoMovieRigSurfacePatch;

  /**
   * Where the `surface` lies, in the frame of the contact, with `+Y` outward of the
   * surface. `holds` counts in the same axes. Absent, it is the frame of the
   * contact. Without a `surface` it has no meaning.
   */
  surfaceFrame?: IAutoMovieRigidTransform;

  /**
   * What a relation with it holds when the relation does not state it, as
   * `IAutoMovieRigSite.holds`. Absent holds all six directions.
   */
  holds?: IAutoMovieDirections;

  /**
   * Radius, metres, on which what a turning joint carries rolls about the axis
   * of the joint over whatever it touches. Absent, it does not roll.
   *
   * @exclusiveMinimum 0
   */
  rollingRadius?: number;

  /**
   * What drives an articulation by itself, such as a motor or a brake, as the
   * `strength` of a rig's coordinate: newton metres for a turn, newtons for a
   * slide. A `most` of 0 both ways is an axle that turns freely. Absent, it is
   * unknown. Where the `rig` of an `entity` states a strength for the same
   * coordinate, that one counts.
   */
  strength?: IAutoMovieRigStrength;

  /**
   * Points of a support in the XZ plane of the frame, in any order, or `null` for
   * none; `y` is ignored. Their convex hull is its surface.
   *
   * @minItems 3
   */
  extent: IAutoMovieVector3[] | null;

  /**
   * Thickness along the frame's `Z` of what closes on it has to go round, metres,
   * such as the diameter of a bar whose length runs along `+X`. Absent, it is
   * unknown.
   *
   * @exclusiveMinimum 0
   */
  aperture?: number;

  /**
   * Size along the frame's `Z`, metres, centred on it unless a `surface` says
   * where it lies.
   *
   * @exclusiveMinimum 0
   */
  depth?: number;

  /**
   * Id of the model part carrying this material site; its frame and dimensions
   * locate the site on that part throughout its motion. Absent for contacts
   * without a declared material owner.
   */
  materialPart?: string;

  /**
   * Length along the frame's `+X`, metres, centred on it.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * Size along the frame's `+X`, metres, centred on it.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Drawable outline in the frame's XZ plane, metres; `y` is ignored. A simple
   * polygon of at least three points within the `width` by `depth` rectangle;
   * surface graphics are clipped to it. Absent, the outline is the whole rectangle.
   *
   * @minItems 3
   */
  outline?: IAutoMovieVector3[];

  /**
   * Clear height along the frame's `+Y`, metres, of an opening or a room that
   * stands on the frame.
   *
   * @exclusiveMinimum 0
   */
  height?: number;

  /**
   * Id of the joint of this model that opens and closes a room, such as a lid's
   * hinge or a drawer's slider. Absent, nothing closes it.
   */
  gate?: string;

  /**
   * What keeps a load in a room: nothing but its own weight (`open`), the closed
   * `gate` (`lid-closed`), or a fitted tray or foam (`insert`). Absent, it is no
   * room that holds a load.
   */
  retention?: "open" | "lid-closed" | "insert";

  /**
   * Radius, metres: with a `length`, of the round body along `+X`; without one, of
   * a disc or a rim in the XZ plane. For a `crank`, the arm from the axle along
   * `+X`.
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /**
   * Most weight it bears at its frame before it fails, newtons. Absent, it is
   * unknown and nothing is told of a heavier one.
   *
   * @exclusiveMinimum 0
   */
  load?: number;

  /**
   * Largest movement of an articulated part. Degrees for a `hinge` opening, a
   * `knob` turn, a `wheel` turn and a `crank` turn (unlimited
   * when absent). Metres for a `slider` travel along `+X` and a `button`,
   * `pedal` or `trigger` press or pull along `-Y`. Absent on any joint but a
   * `crank`, it does not move this way. A place has none.
   *
   * Positive, except that a joint at this end of its run states 0 with a positive
   * `reverse`.
   *
   * @minimum 0
   */
  travel?: number;

  /**
   * Largest movement of an articulated part the other way from rest, reached by a
   * negative travel: degrees for a turn, such as a double-acting door's swing, metres
   * for a run, such as a slider's along `-X`. At 0, travel runs from 0 to `travel`,
   * which is then positive. Absent, a `wheel` turns `travel` to either side and the
   * others run as at 0. What is no joint ignores it.
   *
   * @minimum 0
   */
  reverse?: number;

  /**
   * Ids of the model's parts that move rigidly with this articulation's travel,
   * such as a door leaf on its hinge. Each id belongs to at most one joint. Absent or empty, the articulation moves no geometry.
   */
  parts?: string[];

  /**
   * How the place repeats as what touches it turns: `round` at any turn, `half`
   * after half a turn, `none` or absent at one turn only. It turns about `+X` where
   * it is a line or states an `aperture`, and about `+Y` elsewhere.
   */
  symmetry?: "round" | "half" | "none";

  /**
   * Id of the articulation affordance of this model that carries this
   * affordance; its frame moves rigidly with that travel, as a door's handle
   * rides its hinge. Its `parts` move with both when it is an articulation. The
   * `rides` chain must not cycle. Absent, the affordance is fixed in the model.
   */
  rides?: string;

  /**
   * Another articulation of the same model whose travel sets this one's, such
   * as a car's road wheels steering with its steering wheel. This travel is
   * `ratio` times the leader's, or the piecewise-linear `table` function of it.
   * A state names the leader, or a follower whose coupling permits `reversible`
   * driving. Absent, the articulation is set on its own.
   */
  follows?: IAutoMovieAffordanceCoupling;

  /**
   * A `hinge`'s limb as a beam along its `+X`, which a sway travel bends in the
   * wind: the bar it carries gives the length and radii, its model the material.
   */
  beam?: IAutoMovieMotionBranch;
}
