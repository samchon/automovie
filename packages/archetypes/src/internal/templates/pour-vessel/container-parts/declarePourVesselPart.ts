import type {
  IAutoMovieModelOption,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypePourVessel } from "../../../../templates/props/AutoMovieArchetypePourVessel";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { POUR_VESSEL_BUILDS } from "../container-geometry/POUR_VESSEL_BUILDS";
import { POUR_VESSEL_MODELS } from "../container-geometry/POUR_VESSEL_MODELS";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedWall } from "../detail-forms/turnedWall";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { barHandle } from "../object-parts/barHandle";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { heldContents } from "../object-parts/heldContents";
import { ownSizes } from "../object-parts/ownSizes";
import { pouredStreams } from "../object-parts/pouredStreams";
import { roundVessel } from "../object-parts/roundVessel";
import { turnedPiece } from "../object-parts/turnedPiece";
import { forwarded } from "../../box/part-templates/mechanism/forwarded";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;
type VesselDim = "height" | "diameter" | "mass";

/** A serving cup, or a pitcher with a spout opposite its handle. */
export function declarePourVesselPart(
  params: AutoMovieArchetypePourVessel.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypePourVessel.Kind = params.kind ?? "pitcher";
  const models: Readonly<Record<string, { readonly fixed: Readonly<Record<VesselDim, number>> }>> =
    kind === "cup" ? POUR_VESSEL_MODELS.cup : POUR_VESSEL_MODELS.pitcher;
  const fallbackModel = kind === "cup" ? "smartCoffee" : "taizeCruche";
  const { fixed } = models[params.model ?? fallbackModel]!;
  const baseBuild = POUR_VESSEL_BUILDS[kind];
  const build: AutoMovieArchetypePourVessel.IBuild = {
    ...baseBuild,
    ...params.build,
    spout: { ...baseBuild.spout, ...params.build?.spout },
  };
  const matter: IObjectPart.Matter = params.matter ?? "ceramic";
  const isSpecimen = params.sizes === "specimen";
  const { size, kg } = ownSizes(fixed, params, [params.wall, params.matter, params.handle, params.build, params.sizes]);
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const wall: Measure = params.wall ?? build.wall;
  const floor: Measure = params.wall ?? build.floor;
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: scaled<string>(build.base, radius) },
      { y: size.height, radius },
    ],
    wall,
    floor,
    matter,
  });
  const middle: Measure = scaled<string>(0.5, size.height);
  const waist: Measure = scaled<string>(sum<never>(0.5, scaled<never>(0.5, build.base)), radius);
  const reach: Measure = scaled<string>(build.spout.reach, radius);
  const spouted: boolean = kind !== "cup";
  const outlet: Measure = spouted ? sum<string>(radius, reach) : difference<string>(radius, wall);
  const bar =
    params.handle === undefined
      ? barHandle("handle", {
          lay: "y-z",
          // The posts begin inside the wall, so they also meet one that leans away.
          at: [0, middle, difference<string>(wall, waist)],
          // The loop is clear between its posts, and as far behind the rim as it opens.
          length: sum<never>(build.loop, scaled<never>(4, build.bar)),
          radius: build.bar,
          stand: difference<string>(
            sum<string>(radius, sum<never>(build.opening, build.bar)),
            difference<string>(waist, wall),
          ),
          matter,
        })
      : undefined;
  const held = params.contents;
  const contents =
    held === undefined
      ? undefined
      : heldContents(
          turnedPiece(
            [
              { y: floor, radius: difference<string>(scaled<string>(build.base, radius), wall) },
              { y: size.height, radius: difference<string>(radius, wall) },
            ],
            { matter: "food" },
          ),
          {
            share: held.share,
            ...(held.density !== undefined ? { density: held.density } : {}),
          },
          { color: held.color },
        );
  const stream =
    held?.stream === undefined
      ? undefined
      : pouredStreams(
          { color: held.color, ...held.stream },
          {
            stream: {
              at: [0, size.height, outlet],
              turn: OBJECT_TURNS.Y_TO_POS_Z,
            },
          },
        );
  const channels = [...(contents?.channels ?? []), ...(stream?.channels ?? [])];
  const outputs = [...(contents?.outputs ?? []), ...(stream?.outputs ?? [])];
  const surface = params.kind === "cup" ? params.surface : undefined;
  const baseRadius: Measure = scaled<string>(build.base, radius);
  const bodyPieces: Record<string, IObjectPart.IPiece> = isSpecimen
    ? {
        floor: turnedPiece(
          [
            { y: 0, radius: baseRadius },
            { y: floor, radius: baseRadius },
          ],
          { matter },
        ),
        wall: {
          ...turnedPiece(
            [
              { y: floor, radius: baseRadius, bore: difference<string>(baseRadius, wall) },
              { y: size.height, radius, bore: difference<string>(radius, wall) },
            ],
            { matter },
          ),
          drawing: turnedWall<string>({
            foot: baseRadius,
            rim: radius,
            wall,
            height: size.height,
          }),
        },
      }
    : {
        body: {
          ...vessel.pieces.body,
          drawing: turnedWall<string>({
            foot: baseRadius,
            rim: radius,
            wall,
            height: size.height,
          }),
        },
      };
  const part = declareObjectPart({
    kg,
    pieces: {
      ...(surface === undefined
        ? dressPieces(
            {
              ...bodyPieces,
              ...bar?.pieces,
              ...(spouted
                ? {
                    // Its open half lies on the wall, so only the outer half stands out.
                    spout: turnedPiece(
                      [
                        { y: scaled<string>(scaled<never>(-1, build.spout.shoulder), size.height), radius: wall },
                        { y: 0, radius: reach, bore: difference<string>(reach, wall) },
                      ],
                      { matter, at: [0, size.height, radius], arc: { from: 0, to: 180 } },
                    ),
                  }
                : {}),
            },
            [
              [/^handleBar$/, ROUND_DRESSES.contouredGrip],
              [/^handlePost/, ROUND_DRESSES.bar],
            ],
          )
        : Object.fromEntries(
            Object.entries({ body: vessel.pieces.body, ...bar?.pieces }).map(([name, piece]) => [
              name,
              { ...piece, opacity: 0 },
            ]),
          )),
      ...contents?.pieces,
      ...stream?.pieces,
    },
    ...(channels.length > 0 ? { rig: { channels }, outputs } : {}),
    components:
      params.handle === undefined
        ? {}
        : {
            handle: {
              part: params.handle,
              at: [0, middle, scaled<string>(-1, waist)],
              turn: BAR_LAYS["y-z"].site,
              sites: { grip: "grip" },
            },
          },
    sites: {
      ...vessel.sites,
      ...(bar !== undefined ? { grip: bar.site } : {}),
      lip: {
        at: [0, size.height, outlet],
        surface: {
          type: "span",
          length: spouted ? reach : scaled<string>(0.5, radius),
          radius: scaled<string>(0.5, wall),
        },
        matter,
      },
    },
  });
  const finalPart =
    surface === undefined
      ? part
      : { ...part, cages: { cupSurface: { material: matter, ...surface } } };
  const checkModel = !isSpecimen && params.model === undefined && (params.height !== undefined || params.diameter !== undefined || params.kg !== undefined);
  const checkLoop = isSpecimen && params.handle === undefined;
  if (!checkModel && !checkLoop) return finalPart;
  const options: Record<string, IAutoMovieModelOption<VesselDim>> = Object.fromEntries(
    Object.entries(models).map(([name, row]) => [name, { figures: row.fixed }]),
  );
  const bindings: Partial<Record<VesselDim, Measure>> = {
    ...(params.height !== undefined ? { height: params.height } : {}),
    ...(params.diameter !== undefined ? { diameter: params.diameter } : {}),
    ...(params.kg !== undefined ? { mass: params.kg } : {}),
  };
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: {
      drawn: AutoMovieArchetypePart.use(finalPart, {
        draw: {
          family: "pourVessel",
          units: { height: "m", diameter: "m", mass: "kg" },
          ...(checkModel
            ? {
                choices: {
                  model: { options },
                },
              }
            : {}),
          ...(checkLoop
            ? {
                constraints: [
                  {
                    terms: { height: 0.5 },
                    minimum: 0.5 * build.loop + 2 * build.bar,
                    reason: "The handle loop clears the table.",
                  },
                ],
              }
            : {}),
          unseeded: "midpoint",
        },
        bindings,
      }),
    },
    joins: {},
    ...forwarded("drawn", finalPart),
  });
}
