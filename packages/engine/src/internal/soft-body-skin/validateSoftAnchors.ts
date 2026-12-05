import {
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorPose,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftNamedState,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineSoftBody } from "../../soft/AutoMovieEngineSoftBody";
import { AutoMovieEngineSoftMaxAnchors } from "../../soft/AutoMovieEngineSoftMaxAnchors";
import { AutoMovieEngineSoftMaxStates } from "../../soft/AutoMovieEngineSoftMaxStates";
import { validateSoftBounded } from "./validateSoftBounded";

/**
 * Validate a soft-body domain's anchors and its named states: the anchors'
 * budget, identities, particles (each held by one anchor only), static
 * positions and moving bindings, then the states' budget, identities and the
 * anchors each poses (declared and posed once). Split from
 * `validateSoftBodyDomain`, which calls it at the same place, so its findings
 * keep their order.
 * Parameter out: The collector the domain's validation writes to.
 * Parameter root: The domain's path.
 * Parameter domain: The domain.
 * Parameter count: The lattice's particle count.
 */
export function validateSoftAnchors(
  out: IAutoMovieViolationCollector,
  root: string,
  domain: Pick<IAutoMovieSoftBodyDomain, "anchors" | "states">,
  count: number,
): void {
  validateSoftBounded(
    out,
    `${root}.anchors`,
    "anchors",
    domain.anchors.length,
    AutoMovieEngineSoftMaxAnchors,
  );
  const anchorIds: string[] = domain.anchors.map(
    (anchor: IAutoMovieSoftAnchor): string => anchor.id,
  );
  domain.anchors.forEach(
    (anchor: IAutoMovieSoftAnchor, index: number): void => {
      const path: string = `${root}.anchors[${index}]`;
      const earlier: IAutoMovieSoftAnchor[] = domain.anchors.slice(0, index);
      AutoMovieEngineSoftBody.validateSoftIdentity(
        out,
        path,
        "anchor",
        anchor.id,
        anchorIds.slice(0, index),
      );
      AutoMovieEngineSoftBody.validateSoftInteger(
        out,
        `${path}.particle`,
        "anchor particle",
        anchor.particle,
        0,
        count - 1,
      );
      if (
        earlier.some(
          (other: IAutoMovieSoftAnchor): boolean =>
            other.particle === anchor.particle,
        )
      )
        out.push(
          "type",
          `${path}.particle`,
          `particle ${anchor.particle} is already held by another anchor`,
          anchor.particle,
        );
      if (anchor.position !== null)
        AutoMovieEngineSoftBody.validateSoftVector(out, `${path}.position`, anchor.position);
      if (anchor.binding !== undefined) {
        if (anchor.position !== null)
          out.push(
            "type",
            `${path}.position`,
            "a moving anchor must leave its static world position null",
            anchor.position,
          );
        AutoMovieEngineSoftBody.validateSoftVector(out, `${path}.binding.offset`, anchor.binding.offset);
      }
    },
  );

  validateSoftBounded(
    out,
    `${root}.states`,
    "named states",
    domain.states.length,
    AutoMovieEngineSoftMaxStates,
  );
  const stateIds: string[] = domain.states.map(
    (state: IAutoMovieSoftNamedState): string => state.id,
  );
  domain.states.forEach(
    (state: IAutoMovieSoftNamedState, index: number): void => {
      const path: string = `${root}.states[${index}]`;
      AutoMovieEngineSoftBody.validateSoftIdentity(
        out,
        path,
        "named state",
        state.id,
        stateIds.slice(0, index),
      );
      state.anchors.forEach(
        (pose: IAutoMovieSoftAnchorPose, at: number): void => {
          const posePath: string = `${path}.anchors[${at}]`;
          if (!anchorIds.includes(pose.anchor))
            out.push(
              "type",
              `${posePath}.anchor`,
              `named state cites anchor "${pose.anchor}", which the domain does not declare`,
              pose.anchor,
            );
          else if (
            state.anchors
              .slice(0, at)
              .some(
                (other: IAutoMovieSoftAnchorPose): boolean =>
                  other.anchor === pose.anchor,
              )
          )
            out.push(
              "type",
              `${posePath}.anchor`,
              `named state poses anchor "${pose.anchor}" twice`,
              pose.anchor,
            );
          AutoMovieEngineSoftBody.validateSoftVector(out, `${posePath}.position`, pose.position);
        },
      );
    },
  );
}
