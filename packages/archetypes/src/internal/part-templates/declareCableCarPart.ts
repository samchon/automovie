import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { declareSlidePanelPart } from "./declareSlidePanelPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare an aerial cable car cabin suspended from a swinging overhead hanger with sliding doors.
 */
export function declareCableCarPart(params: {
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly hangerDrop?: Measure;
  readonly swingLimit?: Measure;
  readonly material?: string;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = {}): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 2.4;
  const width: Measure = params.width ?? 1.8;
  const height: Measure = params.height ?? 2.1;
  const hangerDrop: Measure = params.hangerDrop ?? 1.2;
  const swingLimit: Measure = params.swingLimit ?? 20;
  const material: string = params.material ?? "aluminum";
  const negHalfHeight: Measure = scaled(-0.5, height);

  const gripCarrier = A.frame({
    ropeMount: partPort([0, 0, 0], "base"),
    hangerPivot: partPort([0, 0, 0], "support"),
  });

  const cabin: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth: length },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: 680 },
    },
    ports: {
      hangerArm: partPort([0, scaled(1, hangerDrop), 0], "base"),
      frontDoorMount: partPort([scaled(0.5, width), negHalfHeight, 0.3], "support"),
      rearDoorMount: partPort([scaled(-0.5, width), negHalfHeight, -0.3], "support"),
    },
    sites: {
      inside: {
        frame: partFrame([0, negHalfHeight, 0]),
        surface: { type: "rectangle", width, depth: length },
        material,
      },
      frontSeat: {
        frame: partFrame([0, scaled(-0.3, height), scaled(0.3, length)]),
        surface: { type: "rectangle", width: scaled(0.85, width), depth: 0.42 },
        material: "fabric",
      },
      rearSeat: {
        frame: partFrame([0, scaled(-0.3, height), scaled(-0.3, length)]),
        surface: { type: "rectangle", width: scaled(0.85, width), depth: 0.42 },
        material: "fabric",
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });

  const frontDoor = declareSlidePanelPart({
    openingWidth: 0.9,
    openingHeight: scaled(0.85, height),
    travel: 0.45,
    material,
  });
  const rearDoor = declareSlidePanelPart({
    openingWidth: 0.9,
    openingHeight: scaled(0.85, height),
    travel: 0.45,
    material,
  });

  return A.assemble({
    base: "carrier",
    uses: {
      carrier: A.use(gripCarrier),
      cabin: A.use(cabin),
      frontDoor: A.use(frontDoor),
      rearDoor: A.use(rearDoor),
    },
    joins: {
      hanger: A.hinge(
        A.ref("carrier", "hangerPivot"),
        A.ref("cabin", "hangerArm"),
        [scaled(-1, swingLimit), swingLimit],
      ),
      frontDoorJoin: A.fixed(A.ref("cabin", "frontDoorMount"), A.ref("frontDoor", "mount")),
      rearDoorJoin: A.fixed(A.ref("cabin", "rearDoorMount"), A.ref("rearDoor", "mount")),
    },
    ports: { base: A.ref("carrier", "ropeMount") },
    controls: {
      hanger: { joint: "hanger" },
      frontDoor: A.ref("frontDoor", "open"),
      rearDoor: A.ref("rearDoor", "open"),
    },
    sites: {
      inside: A.ref("cabin", "inside"),
      frontSeat: A.ref("cabin", "frontSeat"),
      rearSeat: A.ref("cabin", "rearSeat"),
    },
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
