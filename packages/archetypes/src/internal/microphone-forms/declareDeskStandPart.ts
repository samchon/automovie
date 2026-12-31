import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { AutoMovieArchetypeCoupling } from "../../primitives/physics/AutoMovieArchetypeCoupling";
import { MEASURE } from "../authored-measures/MEASURE";
import type { DESK_STAND_REFERENCE } from "../microphone/DESK_STAND_REFERENCE";
import { MICROPHONE_BUILDS } from "../microphone/MICROPHONE_BUILDS";
import { MICROPHONE_DRESS } from "../microphone/MICROPHONE_DRESS";
import { drawDeskBase } from "../microphone/drawDeskBase";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, sine, cosine } = MEASURE;

/** Links that follow the bend of the gooseneck; the first one stays with the base. */
const LINKS: number = 8;

/** Total angle a gooseneck bends either way in its plane, degrees, an estimate. */
const BEND: number = 90;

/** A ring of rubber under the base, declared as a disc, an estimate, kg/m³. */
const RUBBER = { matter: "rubber", kgPerM3: 300 } as const;

/** A wound steel hose with a cable in it, an estimate, kg/m³. */
const HOSE = { matter: "steel", kgPerM3: 2000 } as const;

/** A thin can with a capsule in it, an estimate, kg/m³. */
const CAN = { matter: "steel", kgPerM3: 1000 } as const;

/** A basket of wires, mostly air, an estimate, kg/m³. */
const BASKET = { matter: "steel", kgPerM3: 500 } as const;

/**
 * A microphone on a table: a weighted base over a rubber ring, a gooseneck that rises from it and
 * bends to the front in one arc, the capsule with its grille on the end of the neck, and a round
 * mute button on the base's top before it.
 *
 * `neck` counts the turn of one link on the one below, and every other one follows it.
 */
export function declareDeskStandPart(
  params: AutoMovieArchetypeMicrophone.IPartParams<"deskStand">,
  reference: typeof DESK_STAND_REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeMicrophone.IDeskBuild = {
    ...MICROPHONE_BUILDS.deskStand,
    ...params.build,
  };
  const { baseHeight, rubberThickness, neckReach, neckRise } = size;
  const { capsuleLength, grilleLength, muteHeight, muteReach } = size;
  const foot: Measure = times(0.5, size.baseDiameter);
  const crown: Measure = times(0.5, size.topDiameter);
  const wire: Measure = times(0.5, size.neckDiameter);
  const can: Measure = times(0.5, size.capsuleDiameter);
  const basket: Measure = times(0.5, size.grilleDiameter);
  const button: Measure = times(0.5, size.muteDiameter);
  const neckTop: Measure = plus(baseHeight, neckRise);

  const bearing = (index: Measure): Measure => times(90, over(index, LINKS));
  const limit: Measure = over(BEND, less(LINKS, 1));
  const hinge = (index: Measure): IObjectPart.IMove => {
    const angle: Measure = bearing(index);
    return {
      type: "hinge",
      range: [times(-1, limit), limit],
      at: [
        0,
        plus(baseHeight, times(neckRise, sine(angle))),
        less(neckReach, times(neckReach, cosine(angle))),
      ],
      turn: OBJECT_TURNS.Y_TO_NEG_X,
    };
  };
  const link = (index: Measure, on?: string): IObjectPart.IPiece => ({
    ...HOSE,
    turn: OBJECT_TURNS.X_TO_POS_Z,
    on,
    shape: {
      type: "path",
      radius: wire,
      points: [{
        center: { x: neckReach, y: baseHeight },
        radii: { x: neckReach, y: neckRise },
        from: less(180, bearing(index)),
        to: less(180, bearing(plus(index, 1))),
      }],
    },
  });
  const follower = "neck{joint}";
  const ordinal = { dimension: "{joint.next}" };
  const follows = (on: string): IObjectPart.IGroupBody => ({
    moves: { [follower]: { ...hinge(ordinal), on, drive: "follower" } },
  });
  const head = {
    turn: OBJECT_TURNS.Y_TO_POS_Z,
    on: follower,
  } as const;
  const grilleZ: Measure = plus(neckReach, capsuleLength);
  const ring = (radius: Measure, length: Measure) => (place: AutoMovieArchetypeMicrophone.IRing) => ({
    y: times(place.at, length),
    radius: times(place.radius, radius),
  });
  const [grilled, ...grilles] = build.grille.map(ring(basket, grilleLength));
  const [pressed, raised, ...buttons] = build.button.map(ring(button, muteHeight));
  const last: AutoMovieArchetypeMicrophone.IRing = build.button[build.button.length - 1]!;
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        rubber: rodPiece(foot, rubberThickness, {
          ...RUBBER,
          at: [0, times(0.5, rubberThickness), 0],
        }),
        base: turnedPiece(
          [
            { y: rubberThickness, radius: foot },
            { y: baseHeight, radius: crown },
          ],
          {
            matter: "iron",
            kg: size.baseMass,
            drawing: drawDeskBase<string>({
              foot,
              top: crown,
              low: rubberThickness,
              high: baseHeight,
            }),
          },
        ),
        gooseneck0: link(0),
        gooseneck1: link(1, "neck"),
        muteButton: turnedPiece([pressed!, raised!, ...buttons], {
          matter: "plastic",
          at: [0, baseHeight, muteReach],
          on: "muteButton",
        }),
      },
      MICROPHONE_DRESS.deskStand,
    ),
    moves: {
      neck: hinge(1),
      muteButton: {
        type: "slide",
        range: [0, size.muteTravel],
        at: [0, plus(baseHeight, muteHeight), muteReach],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    groups: [{
      index: "joint",
      first: 1,
      count: { name: "links", value: LINKS, least: 3, reason: "A fixed link, a leader and a follower carry the head." },
      extra: -2,
      atFirst: follows("neck"),
      afterFirst: follows("neck{joint.previous}"),
      each: {
        pieces: { "gooseneck{joint.next}": link(ordinal, follower) },
        rig: { couplings: [AutoMovieArchetypeCoupling.follow({ id: `neck/${follower}`, leader: "neck", follower })] },
      },
      atLast: {
        pieces: dressPieces({
          capsule: turnedPiece(
            [
              { y: 0, radius: wire },
              { y: less(can, wire), radius: can },
              { y: capsuleLength, radius: can },
            ],
            { ...CAN, ...head, at: [0, neckTop, neckReach] },
          ),
          grille: turnedPiece([{ y: 0, radius: can }, grilled!, ...grilles], {
            ...BASKET,
            ...head,
            at: [0, neckTop, grilleZ],
          }),
          grilleBand: {
            ...BASKET,
            ...head,
            at: [0, neckTop, plus(grilleZ, times(build.bandPlace, grilleLength))],
            shape: { type: "torus", radius: basket, tube: times(build.band, basket) },
          },
        }, MICROPHONE_DRESS.deskStand),
        sites: {
          head: {
            ...head,
            at: [0, neckTop, plus(grilleZ, grilleLength)],
            surface: { type: "point" },
            matter: "steel",
          },
        },
      },
    }],
    sites: {
      rest: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: foot },
        matter: "rubber",
      },
      muteButton: {
        at: [0, plus(baseHeight, muteHeight), muteReach],
        surface: { type: "round", radius: times(last.radius, button) },
        matter: "plastic",
        on: "muteButton",
      },
    },
  });
}
