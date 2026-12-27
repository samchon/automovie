import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { roundSection } from "../container-geometry/roundSection";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";
import { contentsOf } from "../vessel-contents/contentsOf";
import { outlineDrinkware } from "./outlineDrinkware";

type Dimension = AutoMovieArchetypeDrinkware.Dimension;
type Declaration = IAutoMovieModelDeclaration<
  AutoMovieArchetypeDrinkware.Affordance,
  Dimension
>;
type Length = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type IFittings = Pick<Declaration, "parts"> &
  Required<Pick<Declaration, "connections" | "sites" | "relations">>;

const dim = quantity<Dimension>;

/** A grip round an upright cylinder, taken from its `-X` side. */
const ROUND = {
  out: { x: -1, y: 0, z: 0 },
  along: { x: 0, y: 1, z: 0 },
} as const;

/**
 * A hollow wall on a separate floor, open at its top, with the loop, the stem and
 * the neck its form has and what stands in it.
 *
 * The drink is seen level however its vessel tilts, and the channel `filling` takes
 * from it or adds to it. Its weight goes with it.
 *
 * @param level Where the drink's surface stands as a share of the height inside
 *   the body, or `null` in an empty vessel.
 */
export function declareDrinkware(
  params: AutoMovieArchetypeDrinkware.IParams,
  form: AutoMovieArchetypeDrinkware.IForm,
  draw: IAutoMovieModelDraw<Dimension>,
  belly: number,
  level: number | null,
): Declaration {
  const { fracture, colors } = params;
  const { stem: stemmed, handle: handled } = form;
  const necked: boolean = form.outline === "shoulder";
  const coat: ICoat = {
    color: colors?.vessel ?? form.color,
    roughness: 0.8,
    opacity: form.opacity,
  };
  const wall = dim("wall");
  const radius = scaled(0.5, dim("diameter"));
  const floor = necked ? radius : scaled(0.5, dim("floorDiameter"));
  const end: Length =
    form.outline === "opening"
      ? radius
      : scaled(0.5, dim(necked ? "neckDiameter" : "rimDiameter"));
  /** The body between its stem and its neck. */
  const base: Length = stemmed ? dim("stemLength") : 0;
  const below: Length = necked
    ? difference(dim("height"), dim("neckHeight"))
    : dim("height");
  const rise: Length = stemmed ? difference(below, base) : below;
  /** The height inside the body, from its floor to its rim or its neck. */
  const body = difference(rise, wall);
  const stations = outlineDrinkware(form, belly, body, floor, radius, end).map(
    ({ y, outer }) => ({ y, outer, inner: difference(outer, wall) }),
  );
  /** All that is open to a drink, up to the rim or the mouth. */
  const room = () => [
    ...stations.map(({ y, inner }) => ({ y, outer: inner })),
    ...(necked
      ? [{ y: sum(body, dim("neckHeight")), outer: difference(end, wall) }]
      : []),
  ];
  const contents =
    level === null
      ? null
      : contentsOf<Dimension>({
          id: "drinkRoom",
          shape: { type: "tube", stations: room() },
          color: colors?.drink ?? form.drinkColor,
          on: { part: "bottom", align: { y: "max" } },
          depth: scaled(level, body),
          mass: { operator: "*", left: dim("fullContents"), right: dim("fill") },
        });
  const fitted: readonly IFittings[] = [
    ...(necked ? [declareNeck(coat, end, wall)] : []),
    ...(stemmed ? [declareStem(coat, wall)] : []),
    ...(handled ? [declareHandle(coat, radius, wall, base, rise)] : []),
  ];
  const model: Declaration = {
    type: "model",
    id: params.id ?? "drinkware",
    ...(params.location === undefined ? {} : { location: params.location }),
    name: form.name,
    draw,
    parts: [
      {
        id: "bottom",
        ...coat,
        shape: { type: "cylinder", radius: floor, height: wall },
      },
      {
        id: "body",
        ...coat,
        shape: { type: "tube", stations },
      },
      ...(contents?.parts ?? []).map((part) => ({ roughness: 0.8, ...part })),
      ...fitted.flatMap((each) => each.parts),
    ],
    // The handle's stubs start in the wall and end in its axis.
    fits: handled
      ? [
          { parts: ["handle", "handle-low", "handle-high"], depth: scaled(0.5, dim("handleDiameter")) },
          { parts: ["body", "handle-low", "handle-high"], depth: scaled(0.5, wall) },
        ]
      : [],
    connections: [
      {
        parent: stemmed ? { part: "stem", align: { y: "max" } } : { part: null },
        child: { part: "bottom", align: { y: "min" } },
      },
      {
        parent: { part: "bottom", align: { y: "max" } },
        child: { part: "body", align: { y: "min" } },
      },
      ...(contents?.connections ?? []),
      ...fitted.flatMap((each) => each.connections),
    ],
    relations: fitted.flatMap((each) => each.relations),
    ...(contents === null ? {} : { outputs: contents.outputs, rig: contents.rig }),
    sites: touching([
      {
        id: "body",
        symmetry: "round",
        at: {
          part: "body",
          align: { y: "min" },
          // A bottle is held where it stands upright, below its shoulder.
          offset: { y: scaled(necked ? belly / 2 : 0.5, body) },
          facing: ROUND,
        },
        aperture: dim("diameter"),
        length: necked ? scaled(belly, body) : body,
      },
      ...fitted.flatMap((each) => each.sites),
      {
        id: "lip",
        at: {
          part: necked ? "neck" : "body",
          align: { y: "max" },
          offset: { z: end },
        },
      },
    ]),
    ...(fracture === undefined
      ? {}
      : {
          fragments: [
            { id: "shards", parts: ["body", "bottom"], sites: ["body"] },
          ],
        }),
    physics: {
      mass: dim("mass"),
      material: form.material,
      acoustic: form.acoustic,
      ...(fracture === undefined ? {} : { outcome: { fracture } }),
    },
  };
  if (params.detail !== "high") return model;
  const bearing = stemmed ? scaled(0.5, dim("baseDiameter")) : floor;
  // Turn the heel of a tumbler into its wall, or dish the foot under a stem.
  const heel = stemmed ? bearing : difference(bearing, scaled(0.75, wall));
  const top = stemmed ? scaled(0.5, dim("stemDiameter")) : bearing;
  // Sample a parabola halfway up. Equal knot spacing keeps the cubic
  // between the bearing and the wall, or between the bearing and the stem.
  const shoulder = difference(
    bearing,
    scaled(0.25, difference(bearing, stemmed ? top : heel)),
  );
  return Detail.apply(model, {
    detail: params.detail,
    drawings: [
      {
        part: stemmed ? "foot" : "bottom",
        form: Sketch.loft([
          roundSection(scaled(-0.5, wall), heel),
          roundSection(0, shoulder),
          roundSection(scaled(0.5, wall), top),
        ]),
      },
      // Keep the actual belly and shoulder stations. Roll the exposed rim
      // within the wall and leave the full bore open below it.
      {
        part: necked ? "neck" : "body",
        form: ringForm([
          [1, 0],
          ...(necked ? [
            [1, 0.78], [0.83, 0.81], [0.83, 0.84], [1, 0.87],
          ] as const : []),
          [1, 0.986], [0.933, 0.993], [0.75, 0.998], [0.5, 1],
          [0.25, 0.998], [0.067, 0.993], [0, 0.986], [0, 0],
        ]),
      },
      ...(stemmed ? [{
        part: "stem",
        form: turnedForm([
          [1, 0], [0.91, 0.03], [0.86, 0.08], [0.85, 0.18],
          [0.85, 0.82], [0.87, 0.92], [0.93, 0.97], [1, 1],
        ]),
      }] : []),
      ...(handled ? ["handle-low", "handle-high"].map((part) => ({
        part,
        form: turnedForm([[1, 0], [1, 0.08], [0.91, 0.23], [0.88, 0.55], [0.94, 0.83], [1, 1]]),
      })) : []),
    ],
  });
}

interface ICoat {
  color: string;
  roughness: number;
  opacity: number;
}

/**
 * A clear loop between two mounts, level with the middle of the body. Each
 * mount starts in the wall at its own height, wherever the wall is there.
 */
function declareHandle(
  coat: ICoat,
  radius: Length,
  wall: Length,
  base: Length,
  rise: Length,
): IFittings {
  const bar = scaled(0.5, dim("handleDiameter"));
  const half = sum(base, scaled(0.5, rise));
  const out = sum(sum(radius, dim("handleOpening")), bar);
  const lift = scaled(0.5, sum(dim("handleLoop"), dim("handleDiameter")));
  const low = difference(half, lift);
  const high = sum(half, lift);
  const at = (y: Length) => ({ part: null, offset: { x: out, y } }) as const;
  return {
    parts: [
      {
        id: "handle",
        ...coat,
        shape: {
          type: "strut",
          radius: bar,
          round: true,
          from: at(low),
          to: at(high),
        },
      },
      ...(
        [
          ["handle-low", low],
          ["handle-high", high],
        ] as const
      ).map(([id, y]) => ({
        id,
        ...coat,
        shape: {
          type: "strut" as const,
          radius: bar,
          from: {
            part: "body",
            cast: {
              // The body stands on a floor as thick as its wall.
              from: {
                part: "body",
                offset: { y: difference(y, sum(base, wall)) },
              },
              toward: { x: 1, y: 0, z: 0 },
              stop: "exit" as const,
            },
            axes: "model" as const,
            offset: { x: scaled(-0.5, wall) },
          },
          to: at(y),
        },
      })),
    ],
    connections: [],
    // The loop of a low vessel may not reach the table.
    relations: [{ type: "above", things: ["handle", "handle-low"] }],
    sites: [
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: "handle",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: dim("handleDiameter"),
        length: dim("handleLoop"),
      },
    ],
  };
}

/** A wine glass's foot and the stem pinched between it and the bowl. */
function declareStem(coat: ICoat, wall: Length): IFittings {
  const stem = difference(dim("stemLength"), wall);
  return {
    parts: [
      {
        id: "foot",
        ...coat,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dim("baseDiameter")),
          height: wall,
        },
      },
      {
        id: "stem",
        ...coat,
        shape: {
          type: "cylinder",
          radius: scaled(0.5, dim("stemDiameter")),
          height: stem,
        },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "foot", align: { y: "min" } } },
      {
        parent: { part: "foot", align: { y: "max" } },
        child: { part: "stem", align: { y: "min" } },
      },
    ],
    relations: [],
    sites: [
      {
        id: "stem",
        symmetry: "round",
        at: { part: "stem", facing: ROUND },
        aperture: dim("stemDiameter"),
        length: stem,
      },
    ],
  };
}

/** A bottle's neck and its mouth. */
function declareNeck(coat: ICoat, outer: Length, wall: Length): IFittings {
  const neck = dim("neckHeight");
  const inner = difference(outer, wall);
  return {
    parts: [
      {
        id: "neck",
        ...coat,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer, inner },
            { y: neck, outer, inner },
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: "body", align: { y: "max" } },
        child: { part: "neck", align: { y: "min" } },
      },
    ],
    relations: [],
    sites: [
      {
        id: "neck",
        symmetry: "round",
        at: { part: "neck", align: { y: "center" }, facing: ROUND },
        aperture: dim("neckDiameter"),
        length: neck,
      },
      {
        id: "mouth",
        at: { part: "neck", align: { y: "max" } },
      },
    ],
  };
}
