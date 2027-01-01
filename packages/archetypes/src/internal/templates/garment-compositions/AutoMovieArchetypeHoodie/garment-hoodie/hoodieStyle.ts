import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentSite,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentClosure } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { hemBandDepth } from "../garment-shirt/hemBandDepth";
import { sideLevels } from "../garment-shirt/sideLevels";
import { zipLimit } from "../garment-shirt/zipLimit";
import { hoodieHood } from "./hoodieHood";
import { hoodiePocket } from "./hoodiePocket";

type Formula = IAutoMovieGarmentDeclaration.Formula;

const SIDES = [
  ["left", "Left"],
  ["right", "Right"],
] as const;

/** The hood, the kangaroo pocket and the places of a hoodie on the shirt's cut. */
export function hoodieStyle(
  params: AutoMovieArchetypeHoodie.IParams<Formula>,
  attachedWaist: boolean,
): AutoMovieArchetypeShirt.IStyle {
  const { pocket, stations, slider } = params;
  const first: Formula = stations?.[0] ?? 0;
  const zipRest = typeof first === "number"
    ? first / 2
    : { at: 0, plus: { "zip.rest": 1 } };
  const pull = stations === undefined
    ? { sites: [], solids: [] }
    : AutoMovieArchetypeGarmentClosure.pull({
        id: "zip",
        piece: "left.placket",
        closure: "placket",
        rest: {
          point: { x: 0, y: zipRest },
          toward: { x: 0, y: 0 },
        },
        marks: stations.map((y, i) => ({
          point: { x: 0, y: typeof y === "number" ? y : { at: 0, plus: { [`station.${i}`]: 1 } } },
          toward: { x: 0, y: 0 },
        })),
        top: {
          closure: "hood",
          point: "neckline",
          toward: { x: 0, y: 0 },
        },
        ...(slider === undefined ? {} : { body: slider }),
      });
  return {
    name: "hoodie",
    // As FreeSewing sews its hoodie: ribbed cuffs and a waistband folded double. The facing
    // of a closed front is only its middle. An estimate: a front that opens is turned once,
    // which changes how stiff its edge hangs.
    plies: { cuff: 2, placket: stations === undefined ? 1 : 2, hem: 2, ...params.plies },
    neck: hoodieHood(params),
    parts: [
      ...(stations !== undefined && typeof first !== "number"
        ? [{ pieces: [], figures: [{ id: "zip.rest", value: { type: "product" as const, values: [first, 0.5] } }] }]
        : []),
      ...(pocket ? [hoodiePocket(params, pocket)] : []),
    ],
    ...(attachedWaist ? { attachedWaist: true } : {}),
    ...(stations === undefined ? { closed: true } : {}),
    sites: [
      ...(attachedWaist ? [] : [{
        type: "socket" as const,
        id: "wear",
        depth: typeof params.torso === "number" ? params.torso : { at: 0, plus: { torso: 1 } },
        at: { type: "opening" as const, opening: "hem" },
      }]),
      ...AutoMovieArchetypeShirt.cuffs({
        left: params.left,
        ...(params.right === undefined ? {} : { right: params.right }),
      }).sites!,
      // Each mouth leans in from the bottom to the top. Both hands meet in the
      // middle of the pocket.
      ...(pocket ? SIDES.map(
        ([side]): IAutoMovieGarmentSite => ({
          type: "socket",
          id: `${side}KangarooPocket`,
          depth: { at: 0, plus: { "pocket.top": 0.5 } },
          at: {
            type: "line",
            piece: `${side}.front`,
            points: [
              { x: { at: 0, plus: { "pocket.width": 0.5 } }, y: pocket.level },
              { x: { at: 0, plus: { "pocket.top": 0.5 } }, y: { at: 0, plus: { "pocket.level": 1 } } },
            ],
          },
        }),
      ) : []),
      ...(pull.sites ?? []),
    ],
    solids: pull.solids ?? [],
    limits: [
      ...(pocket ? pocketLimits(params, pocket) : []),
      ...(pocket && attachedWaist ? garmentLimits("allowance", params.allowance, ["hem"], {
        minimum: 0, reason: "the pocket mouths have a cut allowance",
      }) : []),
      ...(stations === undefined ? [] : [zipLimit(stations)]),
    ],
  };
}

function pocketLimits(
  params: AutoMovieArchetypeHoodie.IParams<Formula>,
  pocket: AutoMovieArchetypeHoodie.IPocket,
): IAutoMovieGarmentLimit[] {
  return [
      ...garmentLimits("pocket", pocket, ["height"], {
        above: 0,
        reason: "a measure is positive",
      }),
      {
        path: "pocket.top",
        value: pocket.top,
        above: "pocket.facing",
        maximum: pocket.width,
        reason: "each mouth leans in toward the top, outside the facing",
      },
      {
        path: "pocket.level",
        value: pocket.level,
        minimum: hemBandDepth(params) ?? 0,
        reason: "the pocket lies between the hem and the armhole",
      },
      {
        path: "pocket.height",
        value: { at: 0, plus: { "pocket.level": 1 } },
        below: "underarm",
        reason: "the pocket lies between the hem and the armhole",
      },
      ...SIDES.flatMap(([side]) =>
        sideLevels(params).map(
          (level): IAutoMovieGarmentLimit => ({
            path: "pocket.width",
            value: { at: 0, plus: { "pocket.width": 0.5 } },
            below: `${side}.${level}.front`,
            reason: "the pocket ends before the side seam",
          }),
        ),
      ),
  ];
}
