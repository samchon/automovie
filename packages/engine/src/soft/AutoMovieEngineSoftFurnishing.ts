import {
  type IAutoMovieSoftFurnishingFrame,
  type IAutoMovieLowerSoftFurnishing,
  type IAutoMovieValidation,
  type IAutoMovieSoftFurnishing,
  type IAutoMovieValidateSoftFurnishings,
  type AutoMovieSoftAnalysisStatus,
  type IAutoMovieSoftAnalysis,
  type IAutoMovieSoftBodyState,
  type IAutoMovieSoftNamedState,
  type IAutoMovieViolationCollector,
  type IAutoMovieBuiltSpace,
  type IAutoMovieBuiltElement,
  type IAutoMovieSoftBodyDomain,
} from "@automovie/interface";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineSoftBody } from "./AutoMovieEngineSoftBody";
import { AutoMovieEngineBuiltEnvironment } from "../architecture/AutoMovieEngineBuiltEnvironment";

/** Public operations for Auto Movie Engine Soft Furnishing. */
export namespace AutoMovieEngineSoftFurnishing {
  /**
   * Lower one typed furnishing into a cloth surface and explicit
   * rest/solved/not-run/unsupported status. Domain/reference/state/budget
   * failures are reported before solve; unexpected numeric integration failures
   * can still throw. No production/viewer currently calls this public lowering
   * API.
   */
  export function lowerSoftFurnishing(
    props: IAutoMovieLowerSoftFurnishing.IProps,
  ): IAutoMovieSoftFurnishingFrame {
    const { furnishing, domain }: typeof props = props;
    /*
     * Create the explicit computation status and unsupported-case report for this
     * furnishing domain.
     */
    function analysis(
      status: AutoMovieSoftAnalysisStatus,
      reason: string | null,
      unsupported: string[] = [],
    ): IAutoMovieSoftAnalysis {
      return {
        domain: domain.id,
        kind: "soft-body",
        status,
        reason,
        unsupported,
      };
    }
    function frame(
      report: IAutoMovieSoftAnalysis,
      state: IAutoMovieSoftBodyState | null,
    ): IAutoMovieSoftFurnishingFrame {
      return {
        furnishing: furnishing.id,
        analysis: report,
        state,
        surface:
          state === null ? null : AutoMovieEngineSoftBody.softBodySurfaceGeometry({ domain, state }),
      };
    }

    // The two records arrive separately, so the pairing is checked rather than
    // trusted: solving one panel under another furnishing's identity would
    // produce a frame that looks solved and answers for nothing that was bound.
    if (furnishing.domain !== domain.id)
      return frame(
        analysis(
          "not-run",
          `soft furnishing "${furnishing.id}" draws soft body "${furnishing.domain}", not the supplied "${domain.id}"`,
        ),
        null,
      );
    const validation: IAutoMovieValidation = AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain });
    if (validation.success === false)
      return frame(
        analysis(
          "not-run",
          `soft body "${domain.id}" did not validate, so no state was computed`,
        ),
        null,
      );
    if (
      furnishing.state !== null &&
      domain.states.every(
        (state: IAutoMovieSoftNamedState): boolean =>
          state.id !== furnishing.state,
      )
    )
      return frame(
        analysis(
          "not-run",
          `soft body "${domain.id}" does not declare a named state "${furnishing.state}"`,
        ),
        null,
      );
    if (domain.selfCollision === true)
      return frame(
        analysis(
          "unsupported",
          `soft body "${domain.id}" asks for cloth-on-cloth contact, which this solver tier does not provide; the rest configuration is returned and no solve is claimed`,
          ["self-collision"],
        ),
        AutoMovieEngineSoftBody.simulateSoftBody(domain, 0, furnishing.state),
      );
    if (furnishing.mode === "rest")
      return frame(
        analysis("rest", null),
        AutoMovieEngineSoftBody.simulateSoftBody(domain, 0, furnishing.state),
      );
    const step: number = AutoMovieEngineSoftBody.softBodyStepAt(domain, props.time);
    if (step > domain.solver.maxSteps)
      return frame(
        analysis(
          "not-run",
          `shot second ${props.time} lands on step ${step} of soft body "${domain.id}", past the ${domain.solver.maxSteps} steps its own budget declares`,
        ),
        null,
      );
    return frame(
      analysis("solved", null),
      AutoMovieEngineSoftBody.simulateSoftBody(domain, step, furnishing.state),
    );
  }

  /**
   * Refuse duplicate typed furnishing bindings to the same world-space cloth
   * domain, independently of building grouping. Domain and furnishing ids use
   * code-unit order; source indices still identify the original conflicting
   * rows.
   */
  export function validateAutoMovieSoftFurnishingDomainOwnership(
    furnishings: readonly IAutoMovieSoftFurnishing[],
  ): IAutoMovieValidation {
    const byDomain: Map<
      string,
      IValidateSoftFurnishingDomainOwnershipByDomainEntryItem[]
    > = new Map<
      string,
      { furnishing: IAutoMovieSoftFurnishing; index: number }[]
    >();
    furnishings.forEach(
      (furnishing: IAutoMovieSoftFurnishing, index: number): void => {
        const owners: IValidateSoftFurnishingDomainOwnershipOwner[] =
          byDomain.get(furnishing.domain) ?? [];
        owners.push({ furnishing, index });
        byDomain.set(furnishing.domain, owners);
      },
    );
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    for (const domain of [...byDomain.keys()].sort(
      AutoMovieEngineText.compareCodeUnits,
    )) {
      const owners: IValidateSoftFurnishingDomainOwnershipOwnersOwner[] = byDomain
        .get(domain)!
        .sort(
          (
            left: { furnishing: IAutoMovieSoftFurnishing; index: number },
            right: { furnishing: IAutoMovieSoftFurnishing; index: number },
          ): number => {
            const compared: number = AutoMovieEngineText.compareCodeUnits(
              left.furnishing.id,
              right.furnishing.id,
            );
            return compared !== 0 ? compared : left.index - right.index;
          },
        );
      const owner: IValidateSoftFurnishingDomainOwnershipOwnerShape = owners[0]!;
      for (const duplicate of owners.slice(1))
        out.push(
          "type",
          `$input.furnishings[${duplicate.index}].domain`,
          `soft body domain "${domain}" is already drawn by furnishing "${owner.furnishing.id}"`,
          domain,
        );
    }
    return out.toValidation();
  }

  /**
   * Join typed furnishings to domains, supports and room volumes, then inspect
   * held rest particles.
   */
  export function validateSoftFurnishings(
    props: IAutoMovieValidateSoftFurnishings.IProps,
  ): IAutoMovieValidation {
    const { environment, furnishings, domains }: typeof props = props;
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const root: string = "$input";

    if (props.domainOwnership !== "prevalidated") {
      const ownership: IAutoMovieValidation =
        validateAutoMovieSoftFurnishingDomainOwnership(furnishings);
      if (ownership.success === false) out.items.push(...ownership.violations);
    }

    const spaces: Map<string, IAutoMovieBuiltSpace> = new Map(
      environment.spaces.map(
        (space: IAutoMovieBuiltSpace): [string, IAutoMovieBuiltSpace] => [
          space.id,
          space,
        ],
      ),
    );
    const elements: Set<string> = new Set(
      environment.elements.map(
        (element: IAutoMovieBuiltElement): string => element.id,
      ),
    );
    const byDomain: Map<string, IAutoMovieSoftBodyDomain> = new Map(
      domains.map(
        (
          domain: IAutoMovieSoftBodyDomain,
        ): [string, IAutoMovieSoftBodyDomain] => [domain.id, domain],
      ),
    );

    const seenDomains: Set<string> = new Set<string>();
    domains.forEach((domain: IAutoMovieSoftBodyDomain, index: number): void => {
      if (seenDomains.has(domain.id))
        out.push(
          "type",
          `${root}.domains[${index}].id`,
          `soft body domain id "${domain.id}" is duplicated`,
          domain.id,
        );
      seenDomains.add(domain.id);
      const validation: IAutoMovieValidation = AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain });
      // Re-path rather than re-word: the domain's own violation keeps its kind,
      // its measured overshoot and its severity, so a binding report reads as the
      // same finding `validateSoftBodyDomain` would give, at the address the
      // binding knows the domain by.
      if (validation.success === false)
        for (const item of validation.violations)
          out.items.push({
            ...item,
            path: item.path.replace("$input", `${root}.domains[${index}]`),
          });
    });

    const seenFurnishings: Set<string> = new Set<string>();
    furnishings.forEach(
      (furnishing: IAutoMovieSoftFurnishing, index: number): void => {
        const path: string = `${root}.furnishings[${index}]`;
        if (seenFurnishings.has(furnishing.id))
          out.push(
            "type",
            `${path}.id`,
            `soft furnishing id "${furnishing.id}" is duplicated`,
            furnishing.id,
          );
        seenFurnishings.add(furnishing.id);

        if (furnishing.environment !== environment.id)
          out.push(
            "type",
            `${path}.environment`,
            `soft furnishing must cite its owning built environment "${environment.id}"`,
            furnishing.environment,
          );

        const space: IAutoMovieBuiltSpace | undefined = spaces.get(
          furnishing.space,
        );
        if (space === undefined)
          out.push(
            "type",
            `${path}.space`,
            `logical space "${furnishing.space}" does not resolve in built environment "${environment.id}"`,
            furnishing.space,
          );

        const seenSupports: Set<string> = new Set<string>();
        furnishing.supports.forEach((id: string, at: number): void => {
          if (!elements.has(id))
            out.push(
              "type",
              `${path}.supports[${at}]`,
              `support element "${id}" does not resolve in built environment "${environment.id}"`,
              id,
            );
          else if (seenSupports.has(id))
            out.push(
              "type",
              `${path}.supports[${at}]`,
              `support element "${id}" is duplicated`,
              id,
            );
          seenSupports.add(id);
        });

        const domain: IAutoMovieSoftBodyDomain | undefined = byDomain.get(
          furnishing.domain,
        );
        if (domain === undefined) {
          out.push(
            "type",
            `${path}.domain`,
            `soft body domain "${furnishing.domain}" was not supplied with this binding`,
            furnishing.domain,
          );
          return;
        }
        const holds: boolean =
          furnishing.state !== null &&
          domain.states.some(
            (state: IAutoMovieSoftNamedState): boolean =>
              state.id === furnishing.state,
          );
        if (furnishing.state !== null && holds === false)
          out.push(
            "type",
            `${path}.state`,
            `soft body domain "${domain.id}" does not declare a named state "${furnishing.state}"`,
            furnishing.state,
          );
        if (space === undefined || AutoMovieEngineBuiltEnvironment.spaceStatesVolume(space) === false)
          return;
        const particles: number = domain.lattice.columns * domain.lattice.rows;
        if (domain.rest.length !== particles * 3) return;
        // The configuration is checked, not the rest array. An anchor holds its
        // particle at its own target and the held named state moves it again, both
        // before the first step is integrated, so a curtain whose every ring is on
        // the far side of the wall would read as hanging inside the room if only
        // the authored mesh were walked.
        const configuration: number[] = AutoMovieEngineSoftBody.softBodyRestConfiguration(
          domain,
          holds ? furnishing.state : null,
        );
        for (let particle: number = 0; particle < particles; ++particle) {
          const point: IValidateSoftFurnishingsPoint = {
            x: configuration[particle * 3],
            y: configuration[particle * 3 + 1],
            z: configuration[particle * 3 + 2],
          };
          if (
            AutoMovieEngineBuiltEnvironment.environmentContainsPoint(
              environment,
              furnishing.space,
              point,
            ) === false
          ) {
            out.push(
              "type",
              `${path}.domain`,
              `particle ${particle} of "${domain.id}" is held outside space "${furnishing.space}"`,
              point,
            );
            return;
          }
        }
      },
    );

    return out.toValidation();
  }
}

interface IValidateSoftFurnishingDomainOwnershipByDomainEntryItem {
  furnishing: IAutoMovieSoftFurnishing;
  index: number;
}

interface IValidateSoftFurnishingDomainOwnershipOwner {
  furnishing: IAutoMovieSoftFurnishing;
  index: number;
}

interface IValidateSoftFurnishingDomainOwnershipOwnersOwner {
  furnishing: IAutoMovieSoftFurnishing;
  index: number;
}

interface IValidateSoftFurnishingDomainOwnershipOwnerShape {
  furnishing: IAutoMovieSoftFurnishing;
  index: number;
}

interface IValidateSoftFurnishingsPoint {
  x: number;
  y: number;
  z: number;
}
