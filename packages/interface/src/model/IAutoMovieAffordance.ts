import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieMotionBranch } from "../motion/command/movement/IAutoMovieMotionBranch";
import type { IAutoMovieRigStrength } from "../rig/IAutoMovieRigStrength";
import type { IAutoMovieRigSurfaceLine } from "../rig/IAutoMovieRigSurfaceLine";
import type { IAutoMovieRigSurfacePatch } from "../rig/IAutoMovieRigSurfacePatch";
import type { IAutoMovieRigSurfacePoint } from "../rig/IAutoMovieRigSurfacePoint";
import type { IAutoMovieDirections } from "../staging/term/IAutoMovieDirections";
import type { AutoMovieAffordanceKind } from "./AutoMovieAffordanceKind";
import type { AutoMovieGripKind } from "./AutoMovieGripKind";
import type { IAutoMovieAffordanceCoupling } from "./IAutoMovieAffordanceCoupling";

/**
 * A semantic contact point an object declares in its model-local frame, where
 * another body may rest, grab, plug or hang, independent of any bone.
 *
 * Bone attachments couple to a posed skeleton; an affordance marks a
 * model-local contact for prop anchoring and support. Human action laws read
 * the optional dimensions named below, and each field names the kinds that read
 * it. Engine admission checks dimension positivity and resolves references.
 *
 * @todo Waits for the engine to use any declared site and joint with any
 *   effector whose shape and load fit. Then a site with its contact shape, or a
 *   joint, replaces this type.
 */
export interface IAutoMovieAffordance<Id extends string = string> {
  /** Stable id, unique within the model; action targets cite it by this. */
  id: Id;

  /**
   * How an articulation moves, or what a contact is for. Drives which fields
   * apply (see `extent`). Absent, it is no articulation, and offers what its
   * `surface` and its `holds` say.
   */
  kind?: AutoMovieAffordanceKind;

  /**
   * The contact frame in model-local space: `translation` is the contact point,
   * `rotation` orients it with `+Y` out of a stack-top face or socket mouth.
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
   * coordinate, that one counts. Other kinds ignore it.
   */
  strength?: IAutoMovieRigStrength;

  /**
   * Stack-top support points in the affordance-local XZ plane: at least three
   * noncollinear finite points; `y` is ignored. `propSupportFace` takes their
   * convex hull. Other kinds require `null`. No toppling judgment is wired.
   *
   * @minItems 3
   */
  extent: IAutoMovieVector3[] | null;

  /**
   * How a hand holds a `handle`, `bar`, `slider`, `knob`, `wheel` or `rein`;
   * the power grip when absent. Other kinds ignore it.
   */
  grip?: AutoMovieGripKind;

  /**
   * The object's width across the grip, in metres, positive: the diameter a
   * power or hook grip wraps, or the thickness a precision or lateral grip
   * pinches. The hand pre-shapes to it plus a safety margin during the reach
   * (Jeannerod 1984). Absent, a grasping law reads the object's collider.
   *
   * @exclusiveMinimum 0
   */
  aperture?: number;

  /**
   * Positive depth in metres. For a `seat`, runs from the front edge back along
   * `-Z`; for a `surface`, `pedal`, `stirrup` or `cavity`, the extent along `+Z`
   * centred on the frame; for a `socket`, inward against `+Y`. Other kinds ignore it.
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
   * A `seat`'s backrest height above the sitting surface, in metres, positive;
   * absent for a backless seat.
   *
   * @exclusiveMinimum 0
   */
  back?: number;

  /**
   * Whether the seat serves fixed task geometry, such as a thwart whose height
   * the oarlocks set. The sitting law then uses the actor's joint reach rather
   * than an ergonomic height range.
   */
  workingSeat?: boolean;

  /**
   * Whether a `seat` is sat astride, a leg on either side, as a saddle. Absent
   * or `false`, both legs go ahead of the seat. The sitting law reads it to
   * choose how the body mounts and where the legs hang.
   */
  astride?: boolean;

  /**
   * The seat's side the sitter mounts from, its own left or right; absent or
   * `either` serves both sides. A horse is mounted from its left by convention.
   */
  mount?: "left" | "right" | "either";

  /**
   * The affordance each foot of a `seat`'s sitter rests on, keyed by side; each
   * id names an affordance of the same object. A side with no entry rests on
   * nothing of the object; an id the object lacks is refused.
   */
  footrests?: Partial<Record<"left" | "right", string>>;

  /**
   * The affordance each hand of a `seat`'s sitter holds while mounting and
   * sitting, keyed by side; each id names an affordance of the same object. A
   * side with no entry holds nothing; an unknown id is refused.
   */
  handholds?: Partial<Record<"left" | "right", string>>;

  /**
   * Positive length in metres. For a `handle`'s grip, a `bar`, a `ledge` or a
   * `rein`'s held run, along `+X` centred on the frame; for a `stirrup`, the
   * strap length along `+Y`. Other kinds ignore it.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * Positive extent in metres along `+X`, centred on the frame, for a `seat`,
   * `surface`, `pedal` plate, `stirrup` tread, `aperture` opening or `cavity`.
   * Other kinds ignore it.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Drawable outline of a graphic-bearing `surface` in its frame's XZ plane, in
   * metres; `y` ignored. A simple polygon of at least three points within the
   * `width` by `depth` rectangle; surface graphics are clipped to it. Absent,
   * the outline is the whole rectangle. Other kinds leave it absent.
   *
   * @minItems 3
   */
  outline?: IAutoMovieVector3[];

  /**
   * `aperture` or `cavity` clear height along `+Y` from the frame, in metres,
   * positive; other kinds ignore it.
   *
   * @exclusiveMinimum 0
   */
  height?: number;

  /**
   * Id of the articulation of this model that opens and closes a `cavity`, such
   * as a lid's hinge or a drawer's slider. Other kinds leave it absent.
   */
  gate?: string;

  /**
   * What keeps a load in a `cavity`, which declares it: nothing but its own
   * weight (`open`), the closed `gate` (`lid-closed`), or a fitted tray or foam
   * (`insert`). Other kinds leave it absent.
   */
  retention?: "open" | "lid-closed" | "insert";

  /**
   * Positive radius in metres; other kinds ignore it. For a `crank`, the arm
   * length from axle to site along `+X`; for a `wheel`, the rim radius in the
   * XZ plane; for a `bar`, the cross-section radius about `+X` (absent:
   * hand-sized); for a tool `socket`, the contact radius (absent: a point).
   *
   * @exclusiveMinimum 0
   */
  radius?: number;

  /**
   * Most weight a `bar`, `ledge`, `seat` or `surface` bears at its frame before
   * failing, in newtons, positive; absent, the contact bears any load. A
   * support law refuses a stance that exceeds it.
   *
   * @exclusiveMinimum 0
   */
  load?: number;

  /**
   * Largest movement of an articulated part. Degrees for a `hinge` opening, a
   * `knob` turn, a `wheel` turn and a `crank` turn (unlimited
   * when absent). Metres for a `slider` travel along `+X` and a `button`,
   * `pedal` or `trigger` press or pull along `-Y`. Absent on any articulation
   * but a `crank`, the articulation does not move this way. Other kinds ignore
   * it.
   *
   * Positive, except that a `hinge`, `knob`, `slider` or `wheel` at this end of
   * its run states 0 with a positive `reverse`.
   *
   * @minimum 0
   */
  travel?: number;

  /**
   * Largest movement of a `hinge`, `knob`, `slider` or `wheel` the other way
   * from rest, reached by a negative travel: degrees for a turn, such as a
   * double-acting door's swing, metres for a slider's run along `-X`. At 0,
   * travel runs from 0 to `travel`, which is then positive. Absent, a `wheel`
   * turns `travel` to either side and the others run as at 0. Other kinds
   * ignore it.
   *
   * @minimum 0
   */
  reverse?: number;

  /**
   * Ids of the model's parts that move rigidly with this articulation's travel,
   * such as a door leaf on its hinge. Applies to `hinge`, `slider`, `knob`,
   * `button`, `trigger`, `crank`, `wheel` and `pedal`. Each id belongs to at
   * most one affordance. Absent or empty, the articulation moves no geometry.
   */
  parts?: string[];

  /**
   * What the frame's `+Y` is on a working affordance. `along` is the direction
   * the object runs toward this point out of its end, such as a muzzle's bore
   * or a torch's beam; `normal` is the outward normal of a working face, such
   * as a bat's strike face or a shield's face. Every working affordance
   * declares it; other contacts leave it absent.
   */
  direction?: "along" | "normal";

  /**
   * How a `handle`'s, `bar`'s or `rein`'s grip repeats as the hand turns about
   * `+X`: `round` at any turn (bottle, rung, rope); `half` after half a turn,
   * with two equal faces (flat handle); `none` at one turn only (pistol grip,
   * mug handle). Every `handle`, `bar` and `rein` declares it.
   *
   * On a working `surface`, optional contact-orientation symmetry of the
   * modeled face about its local `+Y` axis (its working normal or `along`
   * axis): `round` for an axisymmetric circular end, `half` at half a turn,
   * `none` at one turn only. It describes contact orientation only and supplies
   * no drive torque or slot-engagement law. Other kinds leave it absent.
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
