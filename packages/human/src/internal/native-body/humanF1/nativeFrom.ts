import type { AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieHumanSegmentJoint } from "@automovie/interface";
import { AutoMovieHumanF1Centres } from "../../../generation/AutoMovieHumanF1Centres";
import { AutoMovieHumanF1SegmentLengths } from "../../../generation/AutoMovieHumanF1SegmentLengths";
import { placeHumanHipSupport } from "../../leg/placeHumanHipSupport";

import { resolve } from "./resolve";

export function nativeFrom(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
  prepared: IAutoMovieHumanF1NativeLaw.IPrepared,
): IAutoMovieHumanF1.IAssembly {
  // The skeleton first: each segment length moves the joint centre at its far end (`AutoMovieHumanF1SegmentLengths.chain`), then the
  // hip support sets the femur's half-span on that chain. f1's own lengths return the stored chain itself.
  const chain: readonly IAutoMovieHumanSegmentJoint[] =
    placeHumanHipSupport(
      fields,
      AutoMovieHumanF1SegmentLengths.chain(fields.lengths),
      "femur",
    );

  // Every stored datum at the person: spread with its hand or foot, scaled with its digit's last bone, moved with its anchoring joint.
  return prepared.apply(
    fields,
    resolve(undefined, chain, false, (name: string): AutoMovieVector3Tuple =>
      AutoMovieHumanF1Centres.local(name, fields.lengths, chain),
    ),
  );
}
