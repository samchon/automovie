import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { SITE_FRAMES } from "../part-templates/SITE_FRAMES";
import { PART_FRAMES } from "../part-templates/PART_FRAMES";
import { partPort } from "../part-templates/partPort";
import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import type { PartMeasure } from "./PartMeasure";

/**
 * Declare a pure articulated chain of tapered tube links running along `-Z` from origin.
 *
 * Each link beyond the first attaches to its predecessor through a `+Y` hinge (`segment<n>`),
 * exposing `base` at the head tip, `tail` at the rear tip, and floor `rest` sites without
 * computing support offsets or clamping stated dimensions.
 */
export function declareSegmentChainPart(input: {
  readonly segments: readonly {
    readonly key: string;
    readonly length: PartMeasure;
    readonly frontRadius: PartMeasure;
    readonly backRadius: PartMeasure;
    /** With transverse radii the two end sections are oval. */
    readonly widths?: readonly [PartMeasure, PartMeasure];
    readonly mounts?: IAutoMoviePartLeaf["ports"];
    readonly share: PartMeasure;
    readonly material?: string;
    readonly color?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }[];
  readonly bend: PartMeasure;
  readonly totalKg: PartMeasure;
  readonly material: string;
  readonly color?: string;
}): IAutoMoviePartAssembly {
  const rootFrame = A.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    chainStart: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    root: A.use(rootFrame),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};

  const negBend = scaled(-1, input.bend);
  let lastUseKey: string = "root";
  let lastPortName: string = "chainStart";

  for (let i: number = 0; i < input.segments.length; i += 1) {
    const seg = input.segments[i]!;
    const segLeaf: IAutoMoviePartLeaf = A.leaf({
      element: {
        shape: seg.widths ? {
          type: "loft",
          outer: [
            { y: 0, radius: { x: seg.widths[0], z: seg.frontRadius }, segments: 20 },
            { y: seg.length, radius: { x: seg.widths[1], z: seg.backRadius }, segments: 20 },
          ],
        } : {
          type: "tube",
          stations: [
            { y: 0, outer: seg.frontRadius, inner: 0 },
            { y: seg.length, outer: seg.backRadius, inner: 0 },
          ],
        },
        material: seg.material ?? input.material,
        ...((seg.color ?? input.color) !== undefined ? { color: seg.color ?? input.color } : {}),
        weight: { type: "allocated", share: seg.share },
      },
      ports: {
        ...seg.mounts,
        front: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        back: partPort([0, seg.length, 0], "support", PART_FRAMES.IDENTITY),
        pivot: partPort([0, seg.length, 0], "support", PART_FRAMES.Y_TO_POS_Z),
      },
      sites: {
        rest: {
          frame: {
            xyz: [0, scaled(0.5, seg.length), scaled(-1, seg.frontRadius)],
            xyzw: SITE_FRAMES.OUT_NEG_Z_ALONG_POS_Y,
          },
          holds: {},
          surface: {
            type: "span",
            length: seg.length,
            radius: seg.frontRadius,
          },
        },
      },
      ...(seg.drawing !== undefined ? { drawing: seg.drawing } : {}),
    });

    for (const name of Object.keys(seg.mounts ?? {})) ports[name] = A.ref(seg.key, name);
    uses[seg.key] = A.use(segLeaf);
    sites[`${seg.key}Rest`] = A.ref(seg.key, "rest");

    if (i === 0) {
      joins["headMount"] = A.fixed(
        A.ref(lastUseKey, lastPortName),
        A.ref(seg.key, "front"),
      );
    } else {
      const jointName: string = `segment${i}`;
      const hingeFrame = A.frame({
        in: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        out: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
      });
      const hingeKey: string = `${seg.key}Hinge`;
      uses[hingeKey] = A.use(hingeFrame);
      joins[jointName] = A.hinge(
        A.ref(lastUseKey, "pivot"),
        A.ref(hingeKey, "in"),
        [negBend, input.bend],
      );
      joins[`${seg.key}Align`] = A.fixed(
        A.ref(hingeKey, "out"),
        A.ref(seg.key, "front"),
      );
      controls[jointName] = { joint: jointName };
    }

    lastUseKey = seg.key;
    lastPortName = "back";
  }

  return A.assemble({
    base: "root",
    uses,
    joins,
    ports: {
      ...ports,
      base: A.ref("root", "base"),
      tail: A.ref(lastUseKey, lastPortName),
    },
    controls,
    sites,
    totalKg: input.totalKg,
  });
}
