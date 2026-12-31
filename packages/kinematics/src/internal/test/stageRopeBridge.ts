import type {
  IAutoMovieRig,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseCord,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import { TRIAL_SETTING } from "./trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "./trial/TRIAL_WORLD";
import { atMoment } from "./trial/atMoment";
import { createBlockRig } from "./trial/createBlockRig";
import { momentAt } from "./trial/momentAt";
import { onBody } from "./trial/onBody";
import { placeBody } from "./trial/placeBody";
import { spanOf } from "./trial/spanOf";

/**
 * A cart that a straight route leads along Z over a hanging rope.
 *
 * The rope has 8 pieces of 1 m and does not stretch. It weighs 0.8 g, so a cart of 100 kg alone decides
 * where it hangs (`ropeSpot`). Its holds lie at the height 0.
 */
export function stageRopeBridge(props: {
  /** Metres by which the cart hangs below the holds in the middle of the rope. */
  readonly depth: number;
  /** Where the cart begins and ends along Z, metres. */
  readonly from: number;
  readonly to: number;
  /** Kilograms of the cart, 100 without a word, `null` where they are not known. */
  readonly mass?: number | null;
  /** Changes the rig of the cart. */
  readonly cart?: (rig: IAutoMovieRig) => IAutoMovieRig;
  /** What the rope states otherwise. */
  readonly cord?: Partial<IAutoMovieRigLooseCord>;
  /** Loose parts beside the rope. */
  readonly beside?: readonly IAutoMovieRigLoose[];
  /** Whether the bridge itself can move. */
  readonly free?: boolean;
  /** Bodies beside the bridge and the cart. */
  readonly bodies?: readonly IAutoMovieStagingBody[];
  /** Statements beside the route. */
  readonly statements?: readonly IAutoMovieStagingStatement[];
  /** The bodies that the route follows, the bridge alone without a word. */
  readonly onto?: readonly string[];
}): IAutoMovieStaging {
  const { depth, from, to, mass = 100, cart = (rig) => rig, cord = {}, beside = [], free = false, bodies = [], statements = [], onto = ["bridge"] } = props;
  const hold: number = Math.sqrt(16 - depth * depth);
  const bridge: IAutoMovieRig = {
    type: "rig", id: "bridge", materials: [{ id: "rope", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "posts", mass: null, solids: [] }],
    loose: [{
      type: "cord", id: "rope", material: "rope", closed: false, radius: 0.05, density: 1e-4, stretch: null, bend: 0, twist: 0, damping: 0.5,
      rest: Float64Array.from({ length: 27 }, (_, index) => (index % 3 === 2 ? (index - 2) / 3 - 4 : 0)),
      fixed: [{ link: "posts", points: Uint32Array.of(0, 8), at: Float64Array.of(0, 0, -hold, 0, 0, hold) }],
      ...cord,
    }, ...beside],
  };
  return {
    ...TRIAL_SETTING, id: "crossing", end: atMoment("end"),
    bodies: [
      ...bodies,
      placeBody("bridge", bridge, {}, !free),
      placeBody(
        "cart",
        cart(createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass, sites: [] })),
        { place: { position: { x: 0, y: 0.1, z: from }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        true,
      ),
    ],
    statements: [
      momentAt("begin", 0), momentAt("end", 4),
      {
        type: "path", id: "crosses", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
        course: {
          type: "route", frame: onBody("cart"), in: TRIAL_WORLD, pieces: [{ kind: "straight", length: to - from }], onto,
          attitude: { type: "free" },
        },
      },
      ...statements,
    ],
  };
}
