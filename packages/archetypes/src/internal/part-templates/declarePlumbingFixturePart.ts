import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeMixer } from "../../models/architecture/interior/AutoMovieArchetypeMixer";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { declareMixerDeckPart } from "./declareMixerDeckPart";
import { declareMixerPart } from "./declareMixerPart";
import { partFrame } from "./partFrame";
import { partPort } from "./partPort";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare pure sanitary and plumbing fixtures (kitchen sink, washbasin, bathtub,
 * tap, beer tap, shower, toilet) reusing `declareMixerPart` where deck-mounted.
 */
export function declarePlumbingFixturePart(params: {
  readonly kind:
    | "kitchenSink"
    | "washbasin"
    | "bathtub"
    | "tap"
    | "beerTap"
    | "shower"
    | "toilet";
  readonly width?: Measure;
  readonly depth?: Measure;
  readonly height?: Measure;
  readonly material?: string;
  readonly stream?: AutoMovieArchetypeMixer.IStream;
  readonly mixer?: IAutoMoviePart | IAutoMoviePartUse;
  readonly totalKg?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
}): IAutoMoviePartAssembly {
  if (params.kind === "kitchenSink" || params.kind === "washbasin") {
    const mixerPart =
      params.mixer ??
      declareMixerPart({
        ...(params.stream !== undefined ? { stream: params.stream } : {}),
      });
    return declareMixerDeckPart({
      width: params.width ?? (params.kind === "kitchenSink" ? 0.9 : 0.6),
      depth: params.depth ?? (params.kind === "kitchenSink" ? 0.6 : 0.48),
      thickness: params.height ?? 0.04,
      material: params.material ?? (params.kind === "kitchenSink" ? "steel" : "ceramic"),
      mixer: mixerPart,
      hasStream: params.stream !== undefined,
      ...(params.drawing !== undefined ? { slabDrawing: params.drawing } : {}),
    });
  }

  if (params.kind === "tap" || params.kind === "beerTap") {
    return declareMixerPart({
      bodyHeight: params.height ?? (params.kind === "beerTap" ? 0.28 : 0.16),
      material: params.material ?? "steel",
      ...(params.stream !== undefined ? { stream: params.stream } : {}),
      ...(params.drawing !== undefined ? { bodyDrawing: params.drawing } : {}),
    });
  }

  const material: string = params.material ?? "ceramic";
  if (params.kind === "bathtub") {
    const width: Measure = params.width ?? 0.78;
    const depth: Measure = params.depth ?? 1.7;
    const height: Measure = params.height ?? 0.58;
    const halfHeight: Measure = scaled(0.5, height);
    const negHalfHeight: Measure = scaled(-0.5, height);
    const tub: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: { type: "box", width, height, depth },
        material,
        weight:
          params.totalKg !== undefined
            ? { type: "allocated", share: 1 }
            : { type: "measured", kg: 42 },
      },
      ports: {
        base: partPort([0, negHalfHeight, 0], "base"),
        mixerMount: partPort([0, halfHeight, scaled(-0.44, depth)], "support"),
      },
      sites: {
        rest: {
          frame: partFrame([0, negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
          surface: { type: "rectangle", width, depth },
          material,
        },
        inside: {
          frame: partFrame([0, scaled(-0.35, height), 0]),
          surface: { type: "rectangle", width: scaled(0.8, width), depth: scaled(0.85, depth) },
          material,
        },
      },
      ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });
    const mixerUse =
      params.mixer !== undefined
        ? asPartUse(params.mixer)
        : A.use(
            declareMixerPart({
              ...(params.stream !== undefined ? { stream: params.stream } : {}),
            }),
          );
    return A.assemble({
      base: "tub",
      uses: { tub: A.use(tub), mixer: mixerUse },
      joins: {
        mixerJoin: A.fixed(A.ref("tub", "mixerMount"), A.ref("mixer", "mount")),
      },
      ports: { base: A.ref("tub", "base"), mouth: A.ref("mixer", "mouth") },
      sites: {
        rest: A.ref("tub", "rest"),
        inside: A.ref("tub", "inside"),
        mouth: A.ref("mixer", "mouth"),
        grip: A.ref("mixer", "grip"),
      },
      controls: {
        tap: A.ref("mixer", "tap"),
        lift: A.ref("mixer", "lift"),
        ...(params.stream !== undefined ? { pouring: A.ref("mixer", "pouring") } : {}),
      },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }

  if (params.kind === "shower") {
    const height: Measure = params.height ?? 2.1;
    const column: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: 0.016, inner: 0 },
            { y: height, outer: 0.016, inner: 0 },
          ],
        },
        material: params.material ?? "steel",
        weight: { type: "measured", kg: 4.5 },
      },
      ports: {
        base: partPort([0, 0, 0], "base"),
        valveSeat: partPort([0, 1.1, 0.02], "support", PART_FRAMES.Y_TO_POS_Z),
      },
      sites: {
        mouth: {
          frame: partFrame([0, height, 0.32], PART_FRAMES.Y_TO_NEG_Y),
          surface: { type: "round", radius: 0.09 },
          material: params.material ?? "steel",
        },
      },
      ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });
    const knob: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: 0.028, inner: 0 },
            { y: 0.04, outer: 0.028, inner: 0 },
          ],
        },
        material: params.material ?? "steel",
        weight: { type: "measured", kg: 0.2 },
      },
      ports: { pivot: partPort([0, 0, 0], "base") },
      sites: {
        grip: {
          frame: partFrame([0, 0.04, 0]),
          surface: { type: "round", radius: 0.028 },
          material: params.material ?? "steel",
        },
      },
    });
    return A.assemble({
      base: "column",
      uses: { column: A.use(column), knob: A.use(knob) },
      joins: {
        control: A.hinge(A.ref("column", "valveSeat"), A.ref("knob", "pivot"), [-90, 90]),
      },
      ports: { base: A.ref("column", "base") },
      sites: { mouth: A.ref("column", "mouth"), grip: A.ref("knob", "grip") },
      controls: { control: { joint: "control" } },
      ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
    });
  }

  // Toilet with independent hinged seat ring, lid and flush lever.
  const width: Measure = params.width ?? 0.38;
  const depth: Measure = params.depth ?? 0.66;
  const height: Measure = params.height ?? 0.42;
  const halfHeight: Measure = scaled(0.5, height);
  const negHalfHeight: Measure = scaled(-0.5, height);
  const bowl: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height, depth },
      material,
      weight:
        params.totalKg !== undefined
          ? { type: "allocated", share: 1 }
          : { type: "measured", kg: 28 },
    },
    ports: {
      base: partPort([0, negHalfHeight, 0], "base"),
      hingeAxis: partPort([0, halfHeight, scaled(-0.22, depth)], "support", PART_FRAMES.Y_TO_POS_X),
      flushMount: partPort([scaled(0.5, width), sum(halfHeight, 0.28), scaled(-0.35, depth)], "support", PART_FRAMES.Y_TO_POS_X),
    },
    sites: {
      rest: {
        frame: partFrame([0, negHalfHeight, 0], PART_FRAMES.Y_TO_NEG_Y),
        surface: { type: "rectangle", width, depth },
        material,
      },
      inside: {
        frame: partFrame([0, 0, scaled(0.1, depth)]),
        surface: { type: "round", radius: scaled(0.35, width) },
        material,
      },
    },
    ...(params.drawing !== undefined ? { drawing: params.drawing } : {}),
  });
  const ringLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: 0.02, depth: scaled(0.65, depth) },
      material: "plastic",
      weight: { type: "measured", kg: 0.8 },
    },
    ports: { hinge: partPort([0, -0.01, scaled(-0.325, depth)], "base", PART_FRAMES.Y_TO_POS_X) },
    sites: {
      seat: {
        frame: partFrame([0, 0.01, scaled(0.325, depth)]),
        surface: { type: "rectangle", width, depth: scaled(0.65, depth) },
        material: "plastic",
      },
    },
  });
  const lidLeaf: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width, height: 0.02, depth: scaled(0.65, depth) },
      material: "plastic",
      weight: { type: "measured", kg: 0.9 },
    },
    ports: { hinge: partPort([0, -0.03, scaled(-0.325, depth)], "base", PART_FRAMES.Y_TO_POS_X) },
  });
  const flushLever: IAutoMoviePartLeaf = A.leaf({
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.08 },
      material: "steel",
      weight: { type: "measured", kg: 0.1 },
    },
    ports: { pivot: partPort([0, 0, -0.04], "base", PART_FRAMES.Y_TO_POS_X) },
    sites: {
      grip: {
        frame: partFrame([0, 0, 0.04]),
        surface: { type: "rectangle", width: 0.02, depth: 0.04 },
        material: "steel",
      },
    },
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    bowl: A.use(bowl),
    ring: A.use(ringLeaf),
    lid: A.use(lidLeaf),
    flush: A.use(flushLever),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    ring: A.hinge(A.ref("bowl", "hingeAxis"), A.ref("ring", "hinge"), [0, 95]),
    lid: A.hinge(A.ref("bowl", "hingeAxis"), A.ref("lid", "hinge"), [0, 100]),
    flush: A.hinge(A.ref("bowl", "flushMount"), A.ref("flush", "pivot"), [0, 35]),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    rest: A.ref("bowl", "rest"),
    inside: A.ref("bowl", "inside"),
    seat: A.ref("ring", "seat"),
    flushGrip: A.ref("flush", "grip"),
  };
  return A.assemble({
    base: "bowl",
    uses,
    joins,
    ports: { base: A.ref("bowl", "base") },
    controls: {
      ring: { joint: "ring" },
      lid: { joint: "lid" },
      flush: { joint: "flush" },
    },
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
