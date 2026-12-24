import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IContent } from "./IContent";
import type { IProblemView } from "./IProblemView";
import { mapDirection } from "./mapDirection";

/** Write where the root of a body stands, in the frame of the problem. */
export function writeRootContent(
  content: IContent,
  { frame, image: { hand, side, bodies } }: IProblemView,
  body: number,
  root: IAutoMovieRigidTransform,
): void {
  const { position, rotation }: IAutoMovieRigidTransform = AutoMovieGeometryRigidTransform.prepareRelative(frame)(
    root,
  );
  const { multiply } = AutoMovieGeometryQuaternion;
  content.place(mapDirection(hand, side, position));
  content.attitude(multiply(multiply(side, rotation), bodies.get(body)!.back));
}
