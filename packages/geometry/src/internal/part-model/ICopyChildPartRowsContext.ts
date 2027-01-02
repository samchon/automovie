import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { ISubtreePart } from "../model-compiler/ISubtreePart";

/** Context for copying one placed child's materialized rows into the parent table. */
export interface ICopyChildPartRowsContext {
  readonly label: string;
  readonly rootLink: string;
  readonly usedNames: Map<string, number>;
  readonly materialIdMap: ReadonlyMap<string, string> | undefined;
  readonly targeted: number[];
  readonly target: ISubtreePart[];
  mapLink(link: string): string;
  mapFrame(link: string, frame: IAutoMovieTransform): IAutoMovieTransform;
  getRootMount(): (transform: IAutoMovieRigidTransform) => IAutoMovieRigidTransform;
}
