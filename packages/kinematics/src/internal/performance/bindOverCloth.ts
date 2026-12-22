import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IBodySolution } from "../body-solve/IBodySolution";
import { goalFrames } from "../human-goals/goalFrames";
import type { IKinematicBinding } from "./IKinematicBinding";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import { joinedPerformers } from "./joinedPerformers";
import { type IRetainedProps, retainedPropsOf } from "./retainedProps";

type Binding = IAutoMovieResult<Reader, IAutoMovieCompilerFinding, Reader | null>;

/**
 * Bind the bodies of a performance and drape its cloth over them.
 *
 * A goal on a place of a worn cloth needs the cloth, and the cloth needs the
 * bodies. The bodies are then bound without the actions that have such a goal,
 * the cloth is solved over them, every action is bound with the place that this
 * cloth shows, and the cloth is solved once more over the result. Bodies that
 * have nothing to do with those actions keep their first solution. A performance
 * without such a goal binds and drapes once.
 *
 * The hand is at the place of the first cloth. How far its own arm moves the
 * cloth after that is not fed back.
 *
 * @param props.sites The sites of the props that a rigid model gives them.
 * @param props.bind Binds the bodies of a snapshot.
 * @param props.drape Solves the materials over the bodies.
 * @returns The bodies, and what they show with their materials, null where there are no bodies.
 */
export function bindOverCloth({ snapshot, sites, bind, drape }: {
  readonly snapshot: IPerformanceSnapshot;
  readonly sites: IRetainedProps["sites"];
  bind(snapshot: IPerformanceSnapshot, over: Pick<IKinematicBinding, "cloth" | "solve">): Binding;
  drape(bodies: Reader): Binding;
}): { readonly bodies: Binding; readonly draped: Binding | null } {
  const { props, timing } = snapshot;
  const soft = new Map(props.flatMap((prop) => prop.soft ? [[prop.id, prop.soft]] : []));
  /** Whether only the solved cloth knows where this place is. */
  const onCloth = (id: string, site: string): boolean => {
    const material = soft.get(id);
    return material !== undefined && (material.type === "clothFollow" || !sites.get(id)?.has(site));
  };
  const waiting = new Set(timing.humans?.filter((action) =>
    [...soft.keys()].some((id) => goalFrames([action], id).sites.some((site) => onCloth(id, site)))));
  function finish(bodies: Binding) {
    return { bodies, draped: bodies.value && drape(bodies.value) };
  }
  if (!waiting.size) return finish(bind(snapshot, {}));

  const known: (IKinematicBinding.ISolve & { readonly solution: IBodySolution | null })[] = [];
  const first = bind({ ...snapshot, timing: { ...timing, humans: timing.humans!.filter((action) => !waiting.has(action)) } }, {
    solve(request, search) {
      const solution = search();
      known.push({ ...request, solution });
      return solution;
    },
  });
  const cloth = first.value ? drape(first.value).value : null;
  const shown = cloth ? retainedPropsOf(cloth)?.carrier : undefined;
  const changed = joinedPerformers(snapshot, [...waiting].map(({ row }) => row.performer));
  return finish(bind(snapshot, {
    cloth: (id, site, instant) => onCloth(id, site) ? shown?.(id, site, instant) ?? null : undefined,
    solve(request, search) {
      const { stage, performers } = request;
      const same = performers.some((id) => changed.has(id)) ? undefined : known.find((row) => row.stage === stage &&
        row.performers.length === performers.length && row.performers.every((id, i) => id === performers[i]));
      return same ? same.solution : search();
    },
  }));
}
