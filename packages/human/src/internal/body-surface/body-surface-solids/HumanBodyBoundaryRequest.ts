import type {
  IAutoMovieHumanBodyTree,
  IAutoMovieSolidBody,
} from "@automovie/interface";

/**
 * A raw boundary point or face-local traversal of one immutable publication.
 * Identity guards against ordinal reuse across edits and trim replacements.
 */
export type HumanBodyBoundaryRequest = {
  readonly publication: IAutoMovieHumanBodyTree.IOutput;
} & (
  | {
      readonly type: "point";
      /**
       * Raw point ordinal in this publication.
       *
       * @type int64
       * @minimum 0
       */
      readonly index: number;
      readonly point: IAutoMovieSolidBody.IPublishedPoint;
    }
  | {
      readonly type: "cycle";
      /**
       * Incident face ordinal in this publication.
       *
       * @type int64
       * @minimum 0
       */
      readonly face: number;
      readonly role: "cycles" | "domainLoops";
      /**
       * Traversal ordinal within the requested role.
       *
       * @type int64
       * @minimum 0
       */
      readonly index: number;
      readonly cycle: IAutoMovieSolidBody.IPublishedFaceCycle;
    }
);
