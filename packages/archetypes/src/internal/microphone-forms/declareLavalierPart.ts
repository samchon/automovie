import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MEASURE } from "../authored-measures/MEASURE";
import type { LAVALIER_REFERENCE } from "../microphone/LAVALIER_REFERENCE";
import { MICROPHONE_BUILDS } from "../microphone/MICROPHONE_BUILDS";
import { MICROPHONE_DRESS } from "../microphone/MICROPHONE_DRESS";
import { MICROPHONE_JAW } from "../microphone/MICROPHONE_JAW";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { spanning } from "../part-templates/mechanism/spanning";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A steel can with a light capsule in it, kg/m³. With this density the reference microphone has its
 * reference mass.
 */
const CAPSULE = { matter: "steel", kgPerM3: 4700 } as const;

const STEEL = { matter: "steel" } as const;

/**
 * A clip-on microphone: a capsule under a foam windscreen, held by a short mount in front of a
 * spring clip, and a cable that hangs from the capsule's lower end.
 *
 * The clip's front jaw is flat, and its rear face is the plane `Z` zero. The back jaw meets it at the
 * upper tip and flares out below into a lever, which a finger presses to the front jaw to open the
 * tip.
 */
export function declareLavalierPart(
  params: AutoMovieArchetypeMicrophone.IPartParams<"lavalier">,
  reference: typeof LAVALIER_REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params, [params.build]);
  const build: AutoMovieArchetypeMicrophone.ILavalierBuild = {
    ...MICROPHONE_BUILDS.lavalier,
    ...params.build,
  };
  const { capsuleLength, clipWidth, clipHeight, clipThickness, jawGap, cableLength } = size;
  const wind: Measure = times(0.5, size.windscreenDiameter);
  const capsuleZ: Measure = plus(clipThickness, size.mountLength);
  const bottom: Measure = times(-0.5, capsuleLength);
  const cableEnd: Measure = times(-1, cableLength);
  const cableRadius = times(0.5, size.cableDiameter);

  // The outline of the back jaw, `Z` first.
  const tip: Measure = times(0.5, clipHeight);
  const low: Measure = times(-1, tip);
  const bend: Measure = times(build.bend, clipHeight);
  const inner: Measure = times(-1, jawGap);
  const leverInner: Measure = less(inner, times(build.lever, clipHeight));
  const behind = (z: Measure): Measure => less(z, clipThickness);
  const corner = (x: Measure, y: Measure) => ({ x, y });

  // The lever turns about the spring's middle until its lower edge meets the front jaw.
  const pin: IObjectPart.Point = [0, times(-1, bend), times(-0.5, jawGap)];
  const leverOuter: Measure = behind(leverInner);
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        capsule: rodPiece(times(0.5, size.capsuleDiameter), capsuleLength, {
          ...CAPSULE,
          at: [0, 0, capsuleZ],
        }),
        windscreen: {
          matter: "foam",
          at: [0, plus(times(0.5, capsuleLength), times(build.foam, wind)), capsuleZ],
          shape: { type: "ellipsoid", radii: { x: wind, y: times(build.foam, wind), z: wind } },
        },
        mount: rodPiece(times(times(0.5, build.mount), clipThickness), size.mountLength, {
          ...STEEL,
          at: [0, 0, plus(clipThickness, times(0.5, size.mountLength))],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
        jawFront: {
          // Its thickness lies along its own +X.
          ...boxPiece([clipThickness, clipHeight, clipWidth], {
            ...STEEL,
            at: [0, 0, times(0.5, clipThickness)],
            turn: OBJECT_TURNS.X_TO_POS_Z,
          }),
          drawing: MICROPHONE_JAW,
        },
        jawBack: {
          ...STEEL,
          turn: OBJECT_TURNS.X_TO_POS_Z,
          on: "jaw",
          shape: {
            type: "extrusion",
            outer: [
              corner(0, tip),
              corner(behind(0), tip),
              corner(behind(inner), bend),
              corner(behind(inner), times(-1, bend)),
              corner(leverOuter, low),
              corner(leverInner, low),
              corner(inner, times(-1, bend)),
              corner(inner, bend),
            ],
            depth: clipWidth,
          },
        },
        clipSpring: rodPiece(times(0.5, jawGap), clipWidth, {
          ...STEEL,
          at: pin,
          turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
        }),
        cable: {
          matter: "rubber",
          // Only the upper end is fixed. The bottom site belongs to the cable itself.
          at: [0, bottom, capsuleZ],
          shape: { ...spanning([0, 0, 0], [0, cableEnd, 0]), radius: cableRadius },
          yields: { type: "cord", matter: params.cable },
          sites: {
            cableEnd: {
              at: [0, cableEnd, 0],
              turn: OBJECT_TURNS.Y_TO_NEG_Y,
              surface: { type: "point" },
              matter: "rubber",
            },
          },
        },
      },
      MICROPHONE_DRESS.lavalier,
    ),
    moves: {
      jaw: {
        type: "hinge",
        range: [0, 180],
        at: pin,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        stop: { point: [0, low, leverInner], plane: { turn: OBJECT_TURNS.Y_TO_NEG_Z } },
      },
    },
    sites: {
      cableRoot: {
        at: [0, bottom, capsuleZ],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "point" },
        matter: "steel",
      },
      // A finger and a thumb hold the shut clip from the lever's back to the front jaw's face.
      mount: bodyGrip(
        [0, low, times(0.5, plus(leverOuter, clipThickness))],
        "x-z",
        clipWidth,
        times(0.5, less(clipThickness, leverOuter)),
        { matter: "steel" },
      ),
      // What opens the tip presses here.
      lever: {
        at: [0, low, leverOuter],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "steel",
        on: "jaw",
      },
      // The hem of a garment comes between the jaws.
      wear: {
        at: [0, bend, times(-0.5, jawGap)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
