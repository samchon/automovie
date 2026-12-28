import type { IAutoMovieModelCoupling, IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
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
import { followingJoint } from "../part-templates/followingJoint";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times, root, sine, cosine } = MEASURE;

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

  /** The middle of the neck where one link ends and the next begins, 0 at the base. */
  const joint = (index: number): IObjectPart.Point => {
    const degrees: number = (index / LINKS) * 90;
    return [
      0,
      plus(baseHeight, times(sine(degrees), neckRise)),
      times(less(1, cosine(degrees)), neckReach),
    ];
  };
  const names: readonly string[] = Array.from({ length: LINKS - 1 }, (_, index) =>
    index === 0 ? "neck" : `neck${index}`,
  );
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  for (let link = 0; link < LINKS; ++link) {
    const [from, to] = [joint(link), joint(link + 1)];
    const rise: Measure = less(to[1], from[1]);
    const run: Measure = less(to[2], from[2]);
    const name: string | undefined = names[link - 1];
    if (name !== undefined) {
      moves[name] = {
        type: "hinge",
        range: [-BEND / names.length, BEND / names.length],
        at: from,
        // Positive raises the head.
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        ...(link > 1 ? { on: names[link - 2], drive: "follower" as const } : {}),
      };
      if (link > 1) couplings.push(followingJoint(name, "neck", 1));
    }
    pieces[`gooseneck${link}`] = {
      ...HOSE,
      // The arc's forward direction is the model's +Z.
      turn: OBJECT_TURNS.X_TO_POS_Z,
      on: name,
      shape: {
        type: "path",
        radius: wire,
        points: [
          {
            center: { x: neckReach, y: baseHeight },
            radii: { x: neckReach, y: neckRise },
            from: 180 - (90 * link) / LINKS,
            to: 180 - (90 * (link + 1)) / LINKS,
          },
        ],
      },
      // The arc is hardly longer than its chord.
      volume: times(
        times(Math.PI, times(wire, wire)),
        root(plus(times(rise, rise), times(run, run))),
      ),
    };
  }
  const head = {
    turn: OBJECT_TURNS.Y_TO_POS_Z,
    on: names[names.length - 1]!,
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
        ...pieces,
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
          volume: times(
            2 * Math.PI * Math.PI * build.band * build.band,
            times(basket, times(basket, basket)),
          ),
        },
        muteButton: turnedPiece([pressed!, raised!, ...buttons], {
          matter: "plastic",
          at: [0, baseHeight, muteReach],
          on: "muteButton",
        }),
      },
      MICROPHONE_DRESS.deskStand,
    ),
    moves: {
      ...moves,
      muteButton: {
        type: "slide",
        range: [0, size.muteTravel],
        at: [0, plus(baseHeight, muteHeight), muteReach],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    rig: { couplings },
    sites: {
      rest: {
        at: [0, 0, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: foot },
        matter: "rubber",
      },
      // The working point, where the sound enters.
      head: {
        ...head,
        at: [0, neckTop, plus(grilleZ, grilleLength)],
        surface: { type: "point" },
        matter: "steel",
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
