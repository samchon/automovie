import type { IAutoMovieTransform } from "../geometry/IAutoMovieTransform";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieAffordanceKind } from "./AutoMovieAffordanceKind";
import type { AutoMovieGripKind } from "./AutoMovieGripKind";
import type { IAutoMovieAffordanceCoupling } from "./IAutoMovieAffordanceCoupling";

/**
 * A semantic contact point an object declares in its **own model-local frame**,
 * where another body may rest, grab, plug, or hang, independent of any bone.
 *
 * Bone attachments couple to a posed skeleton; an affordance instead marks a
 * model-local contact used by prop anchoring and support consumers. Placement
 * support transforms a stack-top footprint through the affordance and staged
 * matrices.
 *
 * Human action laws read a few optional dimensions and seat flags from an
 * environment contact. They are `grip`, `aperture`, `depth`, `back`, `astride`,
 * `mount`, `length`, `width`, `height`, `radius`, `load`, `travel` and
 * `reverse`. Each names the kinds that read it, and the rest ignore it.
 * `direction` states what a held object's working point's `+Y` is, for the
 * grasp that presents the object for its use. `parts` and `rides` declare which
 * parts and which other affordances move with an articulation's travel.
 * `follows` couples one articulation's travel to another's. Engine admission
 * checks the dimensions' positivity and resolves the references.
 */
export interface IAutoMovieAffordance<Id extends string = string> {
  /** Stable id, unique within the model; action targets cite it by this. */
  id: Id;

  /** What the point is for. Drives which fields apply (see `extent`). */
  kind: AutoMovieAffordanceKind;

  /**
   * The contact frame in the model's local space. `translation` is where the
   * contact sits, and `rotation` orients it, with `+Y` out of a stack-top face
   * or a socket mouth. Seating aligns two of these frames coincident.
   *
   * A `surface` that shows a picture, a sign, a board or a label lies on the
   * model's outer surface. A reader on its `+Y` side reads it with local `+X`
   * to the right and local `-Z` toward the face's top. Surface graphics are
   * laid out in this reading frame.
   */
  frame: IAutoMovieTransform;

  /**
   * Stack-top support points in the affordance-local XZ plane, with at least
   * three noncollinear finite XZ points; y is ignored. The intended footprint
   * is convex: propSupportFace transforms the points and constructs their
   * convex hull, filling any authored concavity. Every other kind, point- or
   * line-like, requires null. This does not establish a wired toppling
   * judgment.
   */
  extent: IAutoMovieVector3[] | null;

  /**
   * How a hand holds a `handle`, `bar`, `slider`, `knob`, `wheel` or `rein`; a
   * grasping law picks the power grip when absent. Other kinds ignore it.
   */
  grip?: AutoMovieGripKind;

  /**
   * The object's width across the grip, metres, positive: the diameter a power
   * or hook grip wraps, or the thickness a precision or lateral grip pinches.
   * The hand pre-shapes to it plus a safety margin during the reach (Jeannerod
   * 1984). Absent, a grasping law reads it from the object's own collider.
   */
  aperture?: number;

  /**
   * A positive depth in metres; other kinds ignore it. For a `seat`, it runs
   * from the front edge back along `-Z`. For a `surface`, `pedal` or `stirrup`,
   * it is the extent along `+Z` centred on the frame. For a `socket`, it runs
   * from the mouth inward against `+Y`, as a bore's or a scabbard's length.
   */
  depth?: number;

  /**
   * The id of the model part carrying this material site. Its frame and
   * dimensions locate the site on that same part throughout its motion. Absent
   * for contacts without a declared material owner.
   */
  materialPart?: string;

  /**
   * A `seat`'s backrest height above the sitting surface, metres, positive;
   * absent for a backless seat. Other kinds ignore it.
   */
  back?: number;

  /**
   * Whether the seat serves a fixed task geometry, such as the thwart whose
   * height is set by the oarlocks. The sitting law uses the actor's joint reach
   * for such seats. Ordinary furniture keeps its ergonomic height range. Other
   * kinds ignore this flag.
   */
  workingSeat?: boolean;

  /**
   * Whether a `seat` is sat astride, a leg on either side of it, as a saddle or
   * a motorcycle's seat is. Absent or false, both legs go ahead of the seat.
   * The seat's shape does not say it: a narrow bench is not straddled, and
   * pedals lie either side of a driver's seat too. A sitting law reads it to
   * choose how the body gets on and off and where the legs hang. Other kinds
   * ignore it.
   */
  astride?: boolean;

  /**
   * The side a `seat` is got onto and off from, the seat's own left or right: a
   * horse is mounted from its left by convention. Absent or `either`, both
   * sides serve, as on a bicycle. A mounting law reads it to refuse the other
   * side. Other kinds ignore it.
   */
  mount?: "left" | "right" | "either";

  /**
   * The affordance each foot of a `seat`'s sitter rests on, by the sitter's
   * side. Each is an id of the same object's affordance of any kind. Examples
   * are a car's accelerator and floor, a bicycle's pedals and a saddle's
   * stirrups. A seat states its own rests. A side it names nothing for rests on
   * nothing of the object, and an id the object lacks is refused. Other kinds
   * ignore it.
   */
  footrests?: Partial<Record<"left" | "right", string>>;

  /**
   * The affordance each hand of a `seat`'s sitter holds while getting on and
   * sitting, by the sitter's side. Each is an id of the same object's
   * affordance of any kind, as a car's steering wheel rim under the driver's
   * inner hand. A side it names nothing for holds nothing of the object, and an
   * id the object lacks is refused. Other kinds ignore it.
   */
  handholds?: Partial<Record<"left" | "right", string>>;

  /**
   * A positive length in metres. For a `handle`'s grip, a `bar`, a `ledge` or a
   * `rein`'s held run, it runs along `+X` centred on the frame. For a
   * `stirrup`, it is the strap's length along `+Y`. Other kinds ignore it.
   */
  length?: number;

  /**
   * The positive extent in metres along `+X`, centred on the frame. It applies
   * to a `seat`, a `surface`, a `pedal`'s plate, a `stirrup`'s tread and an
   * `aperture`'s opening. Other kinds ignore it.
   */
  width?: number;

  /**
   * The drawable outline of a graphic-bearing `surface` in its frame's XZ
   * plane, metres, y ignored. It is a simple polygon of at least three points,
   * such as a STOP sign's octagon. It lies inside the `width` × `depth`
   * rectangle centred on the frame. Surface graphics are clipped to it in every
   * pass, so nothing paints where the face has no surface. Absent, the outline
   * is that whole rectangle. Other kinds must leave it absent.
   */
  outline?: IAutoMovieVector3[];

  /**
   * An `aperture`'s clear height along `+Y` from the frame, metres, positive;
   * other kinds ignore it.
   */
  height?: number;

  /**
   * A positive radius in metres; other kinds ignore it. For a `crank`, it is
   * the arm length from the axle to its site along `+X`. For a `wheel`, it is
   * the rim radius in the frame's XZ plane. For a `bar`, it is the
   * cross-section radius about `+X`; absent, the bar is hand-sized. For a
   * `socket` that is a tool's working point, it is the contact radius, as a
   * brush's bristles; absent, the contact is a point.
   */
  radius?: number;

  /**
   * The most weight a `bar`, `ledge`, `seat` or `surface` bears at its frame
   * before it fails, newtons, positive; absent, the contact bears any load. A
   * support law refuses a stance that loads it past this. Other kinds ignore
   * it.
   */
  load?: number;

  /**
   * The positive largest movement of an articulated part. In degrees: a
   * `hinge`'s opening, a `knob`'s turn, a `wheel`'s turn to either side and a
   * `crank`'s turn, which is unlimited when absent. In metres: a `slider`'s
   * travel along `+X`, and a `button`'s press, a `pedal`'s press or a
   * `trigger`'s pull along `-Y`. Absent on any articulation but a `crank`, the
   * articulation states no travel and stays at rest. Other kinds ignore it.
   */
  travel?: number;

  /**
   * The positive largest movement of a `hinge`, `knob` or `slider` the other
   * way from rest, which a negative travel reaches. It is in degrees for a
   * turn, as a double-acting door's swing or a gun's depression. It is in
   * metres for a slider's run along `-X`. Absent, the articulation does not
   * move the other way, so its travel runs from 0 to `travel`. Other kinds
   * ignore it: a `wheel` already turns either side.
   */
  reverse?: number;

  /**
   * Ids of the model's parts that move rigidly with this articulation's travel.
   * Examples are a door's leaf on its hinge and a drawer's box on its slider.
   * It applies to the `hinge`, `slider`, `knob`, `button`, `trigger`, `crank`,
   * `wheel` and `pedal` kinds. Each id names a part of the owning model and
   * belongs to at most one affordance. Absent or empty, the articulation moves
   * no geometry. Other kinds bind no part: absent or empty.
   */
  parts?: string[];

  /**
   * What the frame's `+Y` is on a working affordance, the place a held object
   * does its work with. `along` is the direction the object runs toward this
   * point, out of its end, as a muzzle's bore, a blade's point or a torch's
   * beam. `normal` is the outward normal of a working face, as a bat's strike
   * face, a hammer's face, a blade's edge or a shield's face. A grasp that
   * presents the object for its use reads it. It tells whether the object's
   * line runs to this point along `+Y` or across it. Every working affordance
   * declares it; any other contact leaves it absent.
   */
  direction?: "along" | "normal";

  /**
   * How a `handle`'s, a `bar`'s or a `rein`'s grip repeats as the hand turns
   * about the axis it wraps (`+X`). `round` means the same grasp exists at any
   * turn, as on a bottle, a rung or a rope. `half` means it repeats after half
   * a turn, with two equal faces, as on a flat handle. `none` means it exists
   * at one turn only, as on a pistol's grip or a mug's handle. A grasp chooser
   * reads it to know which turns about the handle are the same grasp. Every
   * `handle`, `bar` and `rein` declares it; other kinds leave it absent.
   */
  symmetry?: "round" | "half" | "none";

  /**
   * Id of the articulation affordance of the same model that carries this
   * affordance. Its frame moves rigidly with that articulation's travel, as a
   * door's handle rides the door's hinge. When this affordance is itself an
   * articulation, its `parts` move with both. The chain of `rides` ends without
   * returning to itself. Absent, the affordance is fixed in the model.
   */
  rides?: string;

  /**
   * Another articulation of the same model whose travel sets this one's, for
   * the articulation kinds. A car's road wheels steer as its steering wheel
   * turns, and a bow's limbs bend as its string is drawn. This articulation's
   * travel is `ratio` times the leader's, or the piecewise-linear function of
   * the leader's travel that `table` lists. A state names the leader, or a
   * follower whose coupling explicitly permits `reversible` driving. Absent,
   * the articulation is set on its own.
   */
  follows?: IAutoMovieAffordanceCoupling;
}
