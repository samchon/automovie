import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a hollow vessel or container assembly with replaceable handles and optional fixed or hinged lid.
 */
export function declareVesselPart(params: {
  readonly body:
    | {
        readonly shape: "tube";
        readonly outerRadius: Measure;
        readonly innerRadius: Measure;
        readonly height: Measure;
        readonly floorThickness?: Measure;
      }
    | {
        readonly shape: "box";
        readonly width: Measure;
        readonly depth: Measure;
        readonly height: Measure;
        readonly wallThickness?: Measure;
        readonly floorThickness?: Measure;
      };
  readonly material?: string;
  readonly weight: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Weight,
    string
  >;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
  readonly handle?: IAutoMoviePart | IAutoMoviePartUse;
  readonly leftHandle?: IAutoMoviePart | IAutoMoviePartUse;
  readonly rightHandle?: IAutoMoviePart | IAutoMoviePartUse;
  readonly lid?: IAutoMoviePart | IAutoMoviePartUse;
  readonly lidJoin?:
    | { readonly type: "fixed" }
    | {
        readonly type: "hinge";
        readonly range: readonly [Measure, Measure];
        readonly home?: Measure;
      };
  readonly latches?: readonly string[];
  readonly totalKg?: number;
}): IAutoMoviePartAssembly {
  const material: string = params.material ?? "ceramic";
  const height: Measure = params.body.height;
  const floor: Measure = params.body.floorThickness ?? 0.006;
  const halfHeight: Measure = scaled(0.5, height);

  const isTube: boolean = params.body.shape === "tube";
  const halfSpanX: Measure =
    params.body.shape === "tube"
      ? params.body.outerRadius
      : scaled(0.5, params.body.width);
  const halfSpanZ: Measure =
    params.body.shape === "tube"
      ? params.body.outerRadius
      : scaled(0.5, params.body.depth);
  const bodyShape: IAutoMovieModelDeclaration.IBind<
    IAutoMoviePartLeaf.Shape,
    string
  > =
    params.body.shape === "tube"
      ? {
          type: "tube",
          stations: [
            { y: 0, outer: params.body.outerRadius, inner: params.body.innerRadius },
            {
              y: height,
              outer: params.body.outerRadius,
              inner: params.body.innerRadius,
            },
          ],
        }
      : {
          type: "box",
          width: params.body.width,
          height,
          depth: params.body.depth,
        };

  const baseY: Measure = isTube ? 0 : scaled(-0.5, height);
  const topY: Measure = isTube ? height : halfHeight;
  const midY: Measure = isTube ? halfHeight : 0;
  const insideY: Measure = isTube ? floor : difference(floor, halfHeight);

  const restSurface: IAutoMovieModelDeclaration.IBind<
    NonNullable<IAutoMoviePartLeaf["sites"]>[string]["surface"],
    string
  > =
    params.body.shape === "tube"
      ? { type: "round", radius: params.body.outerRadius }
      : {
          type: "rectangle",
          width: params.body.width,
          depth: params.body.depth,
        };
  const insideSurface: IAutoMovieModelDeclaration.IBind<
    NonNullable<IAutoMoviePartLeaf["sites"]>[string]["surface"],
    string
  > =
    params.body.shape === "tube"
      ? { type: "round", radius: params.body.innerRadius }
      : {
          type: "rectangle",
          width: difference(
            params.body.width,
            scaled(2, params.body.wallThickness ?? 0.006),
          ),
          depth: difference(
            params.body.depth,
            scaled(2, params.body.wallThickness ?? 0.006),
          ),
        };

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: partPort([0, baseY, 0], "base"),
    rim: partPort([0, topY, 0], "support"),
    lidHinge: partPort(
      [0, topY, scaled(-1, halfSpanZ)],
      "support",
      PART_FRAMES.Y_TO_POS_X,
    ),
    handleMount: partPort(
      [0, midY, scaled(-1, halfSpanZ)],
      "support",
      PART_FRAMES.Y_TO_NEG_Z,
    ),
    leftHandleMount: partPort(
      [halfSpanX, midY, 0],
      "support",
      PART_FRAMES.Y_TO_POS_X,
    ),
    rightHandleMount: partPort(
      [scaled(-1, halfSpanX), midY, 0],
      "support",
      PART_FRAMES.Y_TO_NEG_X,
    ),
  };

  const vesselBody: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: bodyShape,
      material,
      weight: params.weight,
    },
    ports: bodyPorts,
    sites: {
      rest: {
        frame: partFrame([0, baseY, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: restSurface,
        material,
      },
      inside: {
        frame: partFrame([0, insideY, 0], PART_FRAMES.IDENTITY),
        surface: insideSurface,
        material,
      },
      mouth: {
        frame: partFrame([0, topY, 0], PART_FRAMES.IDENTITY),
        surface: insideSurface,
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    body: AutoMovieArchetypePart.use(vesselBody),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
    rim: AutoMovieArchetypePart.ref("body", "rim"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: AutoMovieArchetypePart.ref("body", "rest"),
    inside: AutoMovieArchetypePart.ref("body", "inside"),
    mouth: AutoMovieArchetypePart.ref("body", "mouth"),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  if (params.handle !== undefined) {
    uses["handle"] = asPartUse(params.handle);
    joins["handleJoin"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "handleMount"),
      AutoMovieArchetypePart.ref("handle", "base"),
    );
    sites["grip"] = AutoMovieArchetypePart.ref("handle", "grip");
  }
  if (params.leftHandle !== undefined) {
    uses["leftHandle"] = asPartUse(params.leftHandle);
    joins["leftHandleJoin"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "leftHandleMount"),
      AutoMovieArchetypePart.ref("leftHandle", "base"),
    );
    sites["leftGrip"] = AutoMovieArchetypePart.ref("leftHandle", "grip");
  }
  if (params.rightHandle !== undefined) {
    uses["rightHandle"] = asPartUse(params.rightHandle);
    joins["rightHandleJoin"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("body", "rightHandleMount"),
      AutoMovieArchetypePart.ref("rightHandle", "base"),
    );
    sites["rightGrip"] = AutoMovieArchetypePart.ref("rightHandle", "grip");
  }
  if (params.lid !== undefined) {
    uses["lid"] = asPartUse(params.lid);
    if (params.lidJoin !== undefined && params.lidJoin.type === "hinge") {
      joins["lid"] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("body", "lidHinge"),
        AutoMovieArchetypePart.ref("lid", "base"),
        params.lidJoin.range,
        params.lidJoin.home !== undefined ? { home: params.lidJoin.home } : undefined,
      );
      controls["lid"] = { joint: "lid" };
    } else {
      joins["lidJoin"] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("body", "rim"),
        AutoMovieArchetypePart.ref("lid", "base"),
      );
    }
    sites["lidGrip"] = AutoMovieArchetypePart.ref("lid", "grip");
  }

  let rig: IAutoMovieModelRig | undefined;
  if (params.latches !== undefined && params.latches.length > 0) {
    const channels: NonNullable<IAutoMovieModelRig["channels"]>[number][] = [];
    const couplings: NonNullable<IAutoMovieModelRig["couplings"]>[number][] = [];
    for (const latchId of params.latches) {
      channels.push({
        id: latchId,
        unit: "share",
        range: { least: 0, most: 1 },
        rest: 0,
      });
      controls[latchId] = { channel: latchId };
      if ("lid" in joins) {
        couplings.push({
          type: "latch",
          id: `${latchId}Lock`,
          locked: { of: "lid" },
          by: { of: latchId },
          free: { least: 0.5, most: 1 },
        });
      }
    }
    rig = { channels, ...(couplings.length > 0 ? { couplings } : {}) };
  }

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    ...(rig !== undefined ? { rig } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
