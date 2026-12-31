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
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeTaper } from "../../../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../../../primitives/shapes/AutoMovieArchetypeTurned";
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
  readonly totalKg?: PartMeasure;
  readonly material: string;
  readonly color?: string;
}): IAutoMoviePartAssembly {
  const rootFrame = AutoMovieArchetypePart.frame({
    base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
    chainStart: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
  });

  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(rootFrame),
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
    const color = seg.color ?? input.color;
    const matter = {
      material: seg.material ?? input.material,
      ...(color === undefined ? {} : { color }),
      weight: { type: "allocated" as const, share: seg.share },
    };
    const made: IAutoMoviePartLeaf = seg.widths
      ? AutoMovieArchetypeTaper.oval({
          stations: [
            { y: 0, width: AutoMovieArchetypeMeasure.product([2, seg.widths[0]]), depth: AutoMovieArchetypeMeasure.product([2, seg.frontRadius]) },
            { y: seg.length, width: AutoMovieArchetypeMeasure.product([2, seg.widths[1]]), depth: AutoMovieArchetypeMeasure.product([2, seg.backRadius]) },
          ],
          matter,
          ...(seg.drawing !== undefined ? { drawing: seg.drawing } : {}),
        })
      : AutoMovieArchetypeTurned.solid({
          stations: [
            { y: 0, radius: seg.frontRadius },
            { y: seg.length, radius: seg.backRadius },
          ],
          matter,
          ...(seg.drawing !== undefined ? { drawing: seg.drawing } : {}),
        });
    const segLeaf: IAutoMoviePartLeaf = {
      ...made,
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
    };

    for (const name of Object.keys(seg.mounts ?? {})) ports[name] = AutoMovieArchetypePart.ref(seg.key, name);
    uses[seg.key] = AutoMovieArchetypePart.use(segLeaf);
    sites[`${seg.key}Rest`] = AutoMovieArchetypePart.ref(seg.key, "rest");

    if (i === 0) {
      joins["headMount"] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(lastUseKey, lastPortName),
        AutoMovieArchetypePart.ref(seg.key, "front"),
      );
    } else {
      const jointName: string = `segment${i}`;
      const hingeFrame = AutoMovieArchetypePart.frame({
        in: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY),
        out: partPort([0, 0, 0], "support", PART_FRAMES.Y_TO_NEG_Z),
      });
      const hingeKey: string = `${seg.key}Hinge`;
      uses[hingeKey] = AutoMovieArchetypePart.use(hingeFrame);
      joins[jointName] = AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref(lastUseKey, "pivot"),
        AutoMovieArchetypePart.ref(hingeKey, "in"),
        [negBend, input.bend],
      );
      joins[`${seg.key}Align`] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(hingeKey, "out"),
        AutoMovieArchetypePart.ref(seg.key, "front"),
      );
      controls[jointName] = { joint: jointName };
    }

    lastUseKey = seg.key;
    lastPortName = "back";
  }

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    ports: {
      ...ports,
      base: AutoMovieArchetypePart.ref("root", "base"),
      tail: AutoMovieArchetypePart.ref(lastUseKey, lastPortName),
    },
    controls,
    sites,
    ...(input.totalKg === undefined ? {} : { totalKg: input.totalKg }),
  });
}
