import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { AutoMovieArchetypeLoadMount } from "../../../../templates/animals/AutoMovieArchetypeLoadMount";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import { PART_FRAMES } from "./PART_FRAMES";
import { asPartUse } from "./asPartUse";
import { partPort } from "./partPort";

/**
 * Declare an animal body attachment mount with independently selectable left and right load slots.
 */
export function declareLoadMountPart(
  params: AutoMovieArchetypeLoadMount.IParams,
): IAutoMoviePartAssembly {
  const halfSpan = params.halfSpan;
  const pad = AutoMovieArchetypePart.frame(
    {
      base: partPort([0, 0, 0], "base", PART_FRAMES.IDENTITY, params.supportFit),
      leftMount: partPort(
        [halfSpan, 0, 0],
        "support",
        PART_FRAMES.Y_TO_POS_X,
        params.loadFit,
      ),
      rightMount: partPort(
        [scaled(-1, halfSpan), 0, 0],
        "support",
        PART_FRAMES.Y_TO_NEG_X,
        params.loadFit,
      ),
    },
    {
      pad: {
        frame: { xyz: [0, 0, 0], xyzw: PART_FRAMES.IDENTITY },
        holds: {},
        surface: {
          type: "rectangle",
          width: scaled(2, halfSpan),
          depth: params.padLength,
        },
      },
    },
  );

  const uses: Record<string, IAutoMoviePartUse> = {
    pad: AutoMovieArchetypePart.use(pad),
  };
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("pad", "base"),
    leftMount: AutoMovieArchetypePart.ref("pad", "leftMount"),
    rightMount: AutoMovieArchetypePart.ref("pad", "rightMount"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    pad: AutoMovieArchetypePart.ref("pad", "pad"),
  };

  if (params.leftLoad !== undefined) {
    uses["leftLoad"] = asPartUse(params.leftLoad);
    joins["leftMount"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("pad", "leftMount"),
      AutoMovieArchetypePart.ref("leftLoad", "base"),
    );
    sites["leftLoadGrip"] = AutoMovieArchetypePart.ref("leftLoad", "grip");
    ports["leftOuter"] = AutoMovieArchetypePart.ref("leftLoad", "outer");
  }
  if (params.rightLoad !== undefined) {
    uses["rightLoad"] = asPartUse(params.rightLoad);
    joins["rightMount"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("pad", "rightMount"),
      AutoMovieArchetypePart.ref("rightLoad", "base"),
    );
    sites["rightLoadGrip"] = AutoMovieArchetypePart.ref("rightLoad", "grip");
    ports["rightOuter"] = AutoMovieArchetypePart.ref("rightLoad", "outer");
  }

  return AutoMovieArchetypePart.assemble({
    base: "pad",
    uses,
    joins,
    ports,
    sites,
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
