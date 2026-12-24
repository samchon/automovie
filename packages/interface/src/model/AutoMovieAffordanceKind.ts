/**
 * The closed set of contacts an object can declare independently of its rig.
 *
 * Every frame's `+Y` points out of the contact, so an arriving hand or seat
 * travels along `-Y`; line-like contacts run along `+X`. Only `stack-top`
 * carries support extent.
 *
 * - `"stack-top"`: a face another object rests on, such as a crate lid or table
 * top. - `"handle"`: a grab point; the hand approaches along `-Y` with its palm
 * facing `-Y`, wraps `+X`, and `length` centres along `+X`. - `"socket"`: a
 * receptacle another contact frame plugs into, such as a sconce or bottle
 * mouth. - `"hook"`: a hanging point. - `"seat"`: frame at the middle of the
 * front edge, `+Y` up, `+Z` the way the sitter faces; the surface runs `depth`
 * back along `-Z` and `width` centred along `+X`. - `"surface"`: a face a body
 * lies, leans, places or writes on; frame at its centre, `+Y` out; `width`
 * along `+X` and `depth` along `+Z`. - `"bar"`: a rod gripped like a handle;
 * axis along `+X`, `length` centred. - `"ledge"`: an edge a body climbs onto;
 * along `+X` for `length`, `+Y` up, `+Z` out from the face below. - `"hinge"`:
 * the axis a leaf turns about, `+Y` along it, `+X` toward the leaf's grip;
 * `travel` degrees about `+Y`, right-hand rule. - `"slider"`: frame at its
 * grip; travels `travel` metres along `+X`. - `"knob"`: turned about `+Y`;
 * `travel` degrees, right-hand rule. - `"button"`: pressed along `-Y` by
 * `travel` metres. - `"trigger"`: frame on the finger face, `+Y` out; pulled
 * along `-Y` by `travel` metres. A finger curls round it from a hand that
 * already grips the object. - `"crank"`: an arm turned about an axle; frame at
 * the axle centre, `+Y` out along it, the arm `radius` metres along `+X` at
 * rest; turns about `+Y`, unlimited without `travel`. - `"wheel"`: a rim turned
 * about its centre; frame at the rim centre, `+Y` out toward the turner; rim
 * `radius` in the XZ plane; `travel` degrees about `+Y` and `reverse` the other
 * way, which is `travel` when absent. - `"pedal"`: a
 * plate a foot presses; frame at its centre, `+Y` toward the sole, `+X` across
 * the foot; `width` by `depth` plate; `travel` metres along `-Y`. -
 * `"stirrup"`: frame at the tread's middle, `+Y` up, `+X` across the foot;
 * `width` along `+X`, `length` the strap straight up along `+Y`. - `"rein"`: a
 * held strap; frame at the held run's middle, `+X` along the strap toward what
 * it leads; `length` the run, `aperture` the strap width. - `"aperture"`: an
 * opening a body passes through; frame at its bottom edge's middle, `+Y` up,
 * `+X` along the threshold, `+Z` through; `width` by `height`. -
 * `"circular-aperture"`: a round opening; frame at its centre, `+Y` normal;
 * `radius` is the clear radius in the XZ plane. - `"cavity"`: the room inside
 * a case, drawer or cabinet; frame at the middle of its inner floor, `+Y` up;
 * the clear box is `width` along `+X`, `depth` along `+Z` and `height` up.
 *
 * @todo Waits for the engine to use any declared site and joint with any
 *   effector whose shape and load fit. Then a site with its contact shape, or a
 *   joint, replaces this type.
 */
export type AutoMovieAffordanceKind =
  | "stack-top"
  | "handle"
  | "socket"
  | "hook"
  | "seat"
  | "surface"
  | "bar"
  | "ledge"
  | "hinge"
  | "slider"
  | "knob"
  | "button"
  | "trigger"
  | "crank"
  | "wheel"
  | "pedal"
  | "stirrup"
  | "rein"
  | "aperture"
  | "circular-aperture"
  | "cavity";
