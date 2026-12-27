import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { asPartUse } from "./asPartUse";

type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

/**
 * Declare a handled tool assembly joining a replaceable handle and working head rigidly or via a joint.
 */
export function declareHandledToolPart(params: {
  readonly handle: IAutoMoviePart | IAutoMoviePartUse;
  readonly head: IAutoMoviePart | IAutoMoviePartUse;
  readonly join?:
    | { readonly type: "fixed" }
    | {
        readonly type: "hinge";
        readonly range: readonly [Measure, Measure];
        readonly home?: Measure;
      }
    | {
        readonly type: "slide";
        readonly range: readonly [Measure, Measure];
        readonly home?: Measure;
      };
  readonly controlName?: string;
  readonly headSites?: readonly string[];
  readonly supportGrip?: boolean;
  readonly totalKg?: number;
}): IAutoMoviePartAssembly {
  const joinSpec = params.join ?? { type: "fixed" as const };
  const controlName: string = params.controlName ?? "action";
  const headSiteNames: readonly string[] = params.headSites ?? ["tip"];

  const uses: Record<string, IAutoMoviePartUse> = {
    handle: asPartUse(params.handle),
    head: asPartUse(params.head),
  };

  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  if (joinSpec.type === "fixed") {
    joins["headJoin"] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("handle", "mount"),
      AutoMovieArchetypePart.ref("head", "mount"),
    );
  } else if (joinSpec.type === "hinge") {
    joins[controlName] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("handle", "mount"),
      AutoMovieArchetypePart.ref("head", "mount"),
      joinSpec.range,
      joinSpec.home !== undefined ? { home: joinSpec.home } : undefined,
    );
    controls[controlName] = { joint: controlName };
  } else {
    joins[controlName] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("handle", "mount"),
      AutoMovieArchetypePart.ref("head", "mount"),
      joinSpec.range,
      joinSpec.home !== undefined ? { home: joinSpec.home } : undefined,
    );
    controls[controlName] = { joint: controlName };
  }

  const sites: Record<string, IAutoMoviePartRef> = {
    grip: AutoMovieArchetypePart.ref("handle", "grip"),
    ...(params.supportGrip
      ? { supportGrip: AutoMovieArchetypePart.ref("handle", "supportGrip") }
      : {}),
  };
  for (const siteName of headSiteNames) {
    sites[siteName] = AutoMovieArchetypePart.ref("head", siteName);
  }

  return AutoMovieArchetypePart.assemble({
    base: "handle",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("handle", "base"),
      mount: AutoMovieArchetypePart.ref("handle", "mount"),
    },
    sites,
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}
