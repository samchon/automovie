import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieErrorBase,
  IAutoMovieResult,
  IAutoMovieRouteManner,
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";
import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";
import { prepareLinkRouteGraph } from "./prepareLinkRouteGraph";
import { routeTurnRadius } from "./routeTurnRadius";
import { sectionSupport } from "./sectionSupport";

/**
 * Route a body through an environment route graph by physical support and manner limits.
 *
 * Outgoing links are partitioned by required support before search so a body that only
 * walks never opens any link without floor support.
 */
export function planLinkRoute(
  props: planLinkRoute.IProps,
  prepared?: ReturnType<typeof prepareLinkRouteGraph>,
): IAutoMovieResult<planLinkRoute.IRoute, planLinkRoute.IError, planLinkRoute.IRoute | null> {
  const { graph, from, to, body, resolveSite, fluidDepth, onLinkOpened } = props;
  const candidate = prepared ?? props.prepared;
  const activePrepared: ReturnType<typeof prepareLinkRouteGraph> =
    candidate?.graph === graph && isPreparedLinkRouteGraph(candidate)
      ? candidate
      : prepareLinkRouteGraph(graph);
  const { portalIndex, spacePortals } = activePrepared;

  const startIds: readonly number[] = resolveEndpoint(from, portalIndex, spacePortals);
  const goalSet = new Set<number>(resolveEndpoint(to, portalIndex, spacePortals));
  if (!startIds.length || !goalSet.size) {
    return {
      success: false,
      value: null,
      errors: [linkError(
        "disconnected",
        null,
        null,
        null,
        null,
        null,
        "A known portal or space endpoint",
        `No route endpoint matched ${!startIds.length ? from : to}.`,
        "Name an existing portal or space in the compiled route graph.",
      )],
    };
  }
  for (const s of startIds) {
    if (goalSet.has(s)) return { success: true, value: { pieces: [], length: 0 } };
  }

  const dims: IBodyDimensions = measureBody(body);
  const candidatesBySupport = buildCandidates(body, dims);
  const supports: IAutoMovieRouteManner.Support[] = ["floor"];
  for (const support of candidatesBySupport.keys())
    if (support !== "floor") supports.push(support);
  const outgoing = activePrepared.outgoing();
  const trials = new Map<IAutoMovieEnvironmentRouteGraph.ILink, ILinkTrial>();
  const trackSpan: boolean = body.manners?.some((manner) =>
    manner.support !== "floor" && manner.maxUnsupportedSpan !== undefined,
  ) ?? false;
  const trackGap = candidatesBySupport.get("none")?.some((m) => m.maxUnsupportedSpan === undefined) ?? false;
  const turns = body.turning.radius > 0;
  const reversible = turns && body.turning.courses.some((a) => a % 360 === 0) &&
    body.turning.courses.some((a) => Math.abs(a % 360) === 180);
  if (trackSpan || trackGap || turns) {
    const goal = searchWithHistory();
    if (!goal) return disconnected();
    if (goal.error) return { success: false, value: null, errors: [goal.error] };
    // The sum of individually representable links and transfers can overflow.
    if (goal.distance === Infinity) return excessiveLength();
    const pieces: planLinkRoute.IPiece[] = [];
    for (let step: ISpanLabel | undefined = goal; step; step = step.prev)
      if (step.piece) appendReversed(pieces, step.piece, step.selected);
    return { success: true, value: { pieces: pieces.reverse(), length: goal.distance } };
  }
  const count: number = graph.portals.length;
  const dist = new Float64Array(count).fill(Infinity);
  const prevPortal = new Int32Array(count).fill(-1);
  const prevTrial: (ILinkTrial | undefined)[] = new Array(count);
  const heap = createIndexMinHeap(new Uint32Array(count));

  for (const s of startIds) {
    dist[s] = 0;
    heap.push(0, s);
  }
  const strict: number | undefined = shortest();
  if (strict !== undefined) {
    if (dist[strict] === Infinity) return excessiveLength();
    const pieces: planLinkRoute.IPiece[] = [];
    for (let v: number = strict; prevPortal[v] !== -1; v = prevPortal[v]!) {
      const trial = prevTrial[v];
      if (trial?.piece) appendReversed(pieces, trial.piece, trial.selected);
    }
    pieces.reverse();
    return { success: true, value: { pieces, length: dist[strict]! } };
  }

  // A later breach can equalize two prefixes. Find the bottleneck first, then
  // minimize distance over all edges admitted at that threshold.
  const limit: number | undefined = leastBreach();
  if (limit !== undefined) {
    // Reuse all strict distances. Only a newly admitted arc can improve one.
    for (const [link, trial] of trials) {
      if (trial.ok || trial.excess > limit) continue;
      const u: number = portalIndex.get(link.from)!;
      if (reached(u)) relax(u, link, trial);
    }
    const goal: number | undefined = shortest(limit);
    if (goal !== undefined) {
      for (let v: number = goal; prevPortal[v] !== -1; v = prevPortal[v]!) {
        const trial = prevTrial[v];
        if (trial?.error && trial.excess === limit)
          return { success: false, value: null, errors: [trial.error] };
      }
    }
  }
  return disconnected();

  function excessiveLength(): ReturnType<typeof planLinkRoute> {
    return {
      success: false,
      value: null,
      errors: [linkError(
        "length", null, null, null, null, Number.MAX_VALUE,
        "A route length representable in binary64 metres",
        `Travel from ${from} to ${to} exceeds the representable length.`,
        "Shorten the route or split it into separately planned trips.",
      )],
    };
  }

  function disconnected(): ReturnType<typeof planLinkRoute> {
    return {
      success: false,
      value: null,
      errors: [linkError(
        "disconnected", null, null, null, null, null,
        "A connected route graph between start and goal",
        `No route connects ${from} to ${to}.`,
        "Connect the spaces with a link or opening.",
      )],
    };
  }

  // A portal can be reached by a shorter climb or by a longer supported
  // approach. Keep both until one is no worse on every future extension.
  function searchWithHistory(): ISpanLabel | undefined {
    const frontiers = new Map<number, ISpanLabel[]>();
    const queue = createBinaryMinHeap<ISpanLabel>((a, b) =>
      a.excess !== b.excess ? a.excess < b.excess :
        a.distance !== b.distance ? a.distance < b.distance :
          a.portal !== b.portal ? a.portal < b.portal : a.order < b.order,
    );
    let order: number = 0;

    function covers(a: ISpanLabel, b: ISpanLabel): boolean {
      return (!b.transfer || a.transfer) && routeTurnRadius.covers(a.run, b.run) && dominates(a, b);
    }

    function offer(
      portal: number, state: IRun, distance: number, prev?: ISpanLabel, piece?: planLinkRoute.IPiece,
      legs?: readonly (routeTurnRadius.ILeg | null)[],
    ): void {
      const row = frontiers.get(portal) ?? [];
      let { error, excess } = state;
      let run = prev?.run;
      if (turns && legs) {
        const turn = routeTurnRadius(run, legs, goalSet.has(portal), reversible);
        run = turn.run;
        const bound = body.turning.radius;
        if (bound - turn.radius > excess) {
          excess = bound - turn.radius;
          error = linkError(
            "turning", piece?.connectorId ?? prev?.piece?.connectorId ?? null, "floor",
            piece?.manner ?? null, turn.radius, bound, `Turn radius at least ${bound} m`,
            `The straight floor run allows a turn radius of only ${turn.radius} m.`,
            "Allow more distance between bends or choose a tighter turning body.",
          );
        }
      }
      const label: ISpanLabel = {
        span: state.span, gap: state.gap, limit: state.limit, error, excess, run,
        ...(piece && state.selected && { selected: state.selected }),
        transfer: prev ? piece !== undefined : startIds.length === 1,
        portal, distance, prev, piece, order: order++,
      };
      if (row.some((old) => old.distance <= distance && covers(old, label))) return;
      const retained = row.filter((old) =>
        old.distance < distance || (old.distance === distance && old.excess === label.excess) ||
        !covers(label, old),
      );
      retained.push(label);
      frontiers.set(portal, retained);
      queue.push(label);
    }

    for (const portal of startIds)
      offer(portal, { span: MOTION_KEY_ZERO, gap: MOTION_KEY_ZERO, limit: undefined, error: undefined, excess: 0 }, 0);
    while (queue.size()) {
      const current = queue.pop();
      const u: number = current.portal;
      if (!frontiers.get(u)!.includes(current)) continue;
      if (goalSet.has(u)) return current;
      const row = outgoing.get(u);
      for (const link of row?.all ?? []) {
        const v: number = portalIndex.get(link.to)!;
        const trial = trialOf(link, current.excess === 0);
        if (!trial) continue;
        const distance: number = current.distance + (trial.piece?.length ?? link.length);
        if (!trial.sections || !trial.piece) {
          offer(v, { ...current, error: trial.error, excess: Infinity }, distance, current);
          continue;
        }
        let states: IRun[] = [{
          span: current.span, gap: current.gap, limit: current.limit, error: current.error, excess: current.excess,
        }];
        for (const section of trial.sections) {
          const next: IRun[] = [];
          for (const state of states) {
            for (const choice of section.choices) {
              const candidate = advanceRun(state, section, choice, link.connectorId, body.gap);
              if (!next.some((other) => dominates(other, candidate))) next.push(candidate);
            }
          }
          states = next;
        }
        for (const state of states)
          offer(v, state, distance, current, state.manner === undefined
            ? trial.piece : { ...trial.piece, manner: state.manner }, trial.legs);
      }
      // A portal transfer has no section declaring a landing. Preserve the
      // active run until the next supported section, even across a seam.
      if (!current.transfer) continue;
      const portal = graph.portals[u]!;
      for (const v of spacePortals.get(portal.spaceId)!) {
        if (u === v) continue;
        const a = portal.frame.position;
        const b = graph.portals[v]!.frame.position;
        const leg = turns ? routeTurnRadius.leg(a, b) : undefined;
        offer(v, current, current.distance + distanceBetween(a, b), current, undefined,
          turns ? (leg ? [leg] : []) : undefined);
      }
    }
    return undefined;
  }

  function trialOf(link: IAutoMovieEnvironmentRouteGraph.ILink, strict = false): ILinkTrial | undefined {
    // Closure removes the arc even from the least-breach search. A different
    // body or manner cannot make a shut gate available.
    if (props.isAvailable && !props.isAvailable(link)) return undefined;
    const known = trials.get(link);
    if (known) return known;
    const trial = evaluateLink(link, strict);
    trials.set(link, trial);
    return trial;
  }

  // A reached portal with overflowing distance has a predecessor. Start portals have distance zero.
  function reached(v: number): boolean {
    return dist[v]! < Infinity || prevPortal[v] !== -1;
  }

  function relax(u: number, link: IAutoMovieEnvironmentRouteGraph.ILink, trial: ILinkTrial): void {
    const v: number = portalIndex.get(link.to)!;
    const candidate: number = dist[u]! + (trial.piece?.length ?? trial.failedLength ?? link.length);
    if (candidate < dist[v]! || !reached(v)) {
      dist[v] = candidate;
      prevPortal[v] = u;
      prevTrial[v] = trial;
      heap.push(candidate, v);
    }
  }

  function shortest(limit?: number): number | undefined {
    const closed = new Uint8Array(count);
    while (heap.size()) {
      const u: number = heap.pop();
      if (goalSet.has(u)) return u;
      closed[u] = 1;
      const row = outgoing.get(u);
      if (row && limit === undefined) {
        for (const support of supports) {
          const links = row.bySupport.get(support);
          if (!links) continue;
          for (const link of links) {
            if (closed[portalIndex.get(link.to)!]) continue;
            const trial = trialOf(link, true);
            if (trial?.ok) relax(u, link, trial);
          }
        }
      } else if (row && limit !== undefined) {
        for (const link of row.all) {
          if (closed[portalIndex.get(link.to)!]) continue;
          const trial = trialOf(link);
          if (trial && trial.excess <= limit) relax(u, link, trial);
        }
      }

      // Direct travel dominates two successive transfers on the same floor.
      // A space endpoint already seeds all its portals at distance zero.
      if (prevPortal[u] === -1 && startIds.length > 1) continue;
      if (prevPortal[u] !== -1 && !prevTrial[u]) continue;
      const portal = graph.portals[u]!;
      for (const v of spacePortals.get(portal.spaceId)!) {
        if (dist[v]! <= dist[u]! && reached(v)) continue;
        const next: number = dist[u]! + distanceBetween(
          portal.frame.position, graph.portals[v]!.frame.position,
        );
        if (next < dist[v]! || !reached(v)) {
          dist[v] = next;
          prevPortal[v] = u;
          prevTrial[v] = undefined;
          heap.push(next, v);
        }
      }
    }
    return undefined;
  }

  function leastBreach(): number | undefined {
    // Floor transfers have zero breach, irrespective of their travel length.
    // The first portal identifies the entire space for this pass only.
    const best: (number | undefined)[] = new Array(count);
    const queue = createIndexMinHeap(new Uint32Array(count));
    const room = (i: number): readonly number[] =>
      spacePortals.get(graph.portals[i]!.spaceId)!;
    const first: number = room(startIds[0]!)[0]!;
    best[first] = 0;
    queue.push(0, first);
    while (queue.size()) {
      const u: number = queue.pop();
      const peers = room(u);
      if (peers.some((v) => goalSet.has(v))) return best[u]!;
      for (const portal of peers) {
        const row = outgoing.get(portal);
        if (!row) continue;
        for (const link of row.all) {
          const v: number = room(portalIndex.get(link.to)!)[0]!;
          if (best[v] !== undefined && best[v]! <= best[u]!) {
            // A shortcut within a reachable space can still shorten the witness.
            if (dist[portal]! < dist[portalIndex.get(link.to)!]!) trialOf(link);
            continue;
          }
          const trial = trialOf(link);
          if (!trial) continue;
          const cost: number = Math.max(best[u]!, trial.excess);
          if (best[v] === undefined || cost < best[v]!) {
            best[v] = cost;
            queue.push(cost, v);
          }
        }
      }
    }
    return undefined;
  }

  function evaluateLink(link: IAutoMovieEnvironmentRouteGraph.ILink, strict: boolean): ILinkTrial {
    for (const section of link.sections) {
      const sup: IAutoMovieRouteManner.Support = sectionSupport(section);
      if (!candidatesBySupport.has(sup)) {
        return {
          ok: false,
          excess: Infinity,
          error: linkError(
            "missing-manner",
            link.connectorId,
            sup,
            null,
            null,
            null,
            `A travel manner supporting "${sup}"`,
            `Body lacks a travel manner for support "${sup}" on link ${link.connectorId}.`,
            `Add a "${sup}" travel manner to the body or route over floor links.`,
          ),
        };
      }
    }
    // The first support selects a bucket. A mixed link requires every
    // section's support before the caller may count or inspect the link.
    if (strict) onLinkOpened?.(link);
    let linkLength: number = 0;
    let worst: ILinkTrial | undefined;
    let selected: ISelection | undefined;
    const detailed = link.sections.length > 1 && !!body.manners?.length;
    let chosenManner: string | undefined;
    let primarySupport: IAutoMovieRouteManner.Support = "floor";
    const collectedHolds: IAutoMovieVector3[] = [];
    let previousSite: IAutoMovieRouteManner.ISiteRef | undefined;
    let previousPosition: IAutoMovieVector3 | undefined;
    const sections: IRunSection[] | undefined = trackSpan || trackGap || turns ? [] : undefined;
    const legs: (routeTurnRadius.ILeg | null)[] | undefined = turns ? [] : undefined;

    for (const section of link.sections) {
      const sup: IAutoMovieRouteManner.Support = sectionSupport(section);
      if (sup !== "floor") primarySupport = sup;
      let pts: IAutoMovieEnvironmentRouteGraph.ISection["points"];
      if (sup === "holds" && section.sites?.length && resolveSite) {
        const indexed = section.sites[0]!.point === undefined ? undefined : new Set<number>();
        const holds: IAutoMovieVector3[] = indexed ? [...section.points] : [];
        for (const ref of section.sites) {
          const target = ref.point;
          const valid = indexed
            ? target !== undefined && Number.isInteger(target) && target >= 0 &&
              target < holds.length && !indexed.has(target)
            : target === undefined;
          // Adjacent sections of a way share the rung at their seam.
          // Its point index changes across the seam, its occurrence does not.
          const prior = previousSite;
          const sameSite = prior && prior.site === ref.site && prior.thing.length === ref.thing.length &&
            prior.thing.every((part, i) => part === ref.thing[i]);
          const pos: IAutoMovieVector3 | null = !valid ? null :
            sameSite && previousPosition ? previousPosition : resolveSite(ref);
          if (pos === null) {
            return {
              ok: false,
              excess: Infinity,
              error: linkError(
                "missing-site",
                link.connectorId,
                sup,
                null,
                null,
                null,
                `Resolved world position for site ${ref.thing.join("/")}/${ref.site}`,
                `Link ${link.connectorId} references unresolved site ${ref.thing.join("/")}/${ref.site}.`,
                "Provide a valid contact site on the placed part.",
              ),
            };
          }
          previousSite = ref;
          previousPosition = pos;
          if (target === undefined) holds.push(pos);
          else {
            indexed!.add(target);
            holds[target] = pos;
          }
        }
        if (holds.length < 2) {
          return {
            ok: false, excess: Infinity,
            error: linkError(
              "missing-site", link.connectorId, sup, null, holds.length, 2,
              "At least two resolved holds",
              `Link ${link.connectorId} has no complete sequence of holds.`,
              "Name both endpoints of the hold sequence or bind individual points by index.",
            ),
          };
        }
        pts = holds as [IAutoMovieVector3, IAutoMovieVector3, ...IAutoMovieVector3[]];
      } else {
        previousSite = undefined;
        pts = section.points;
      }
      let length: IMotionKeyFraction | null = MOTION_KEY_ZERO;
      let secLen: number = 0;
      let maxStep: number = 0;
      let grade: number = 0;
      let riser: number = 0;
      let gap: IMotionKeyFraction | null = MOTION_KEY_ZERO;
      if (legs && sup !== "floor") legs.push(null);
      for (let j: number = 1; j < pts.length; ++j) {
        const a = pts[j - 1]!;
        const b = pts[j]!;
        const step: number = distanceBetween(a, b);
        if (legs && sup === "floor") {
          const leg = routeTurnRadius.leg(a, b);
          if (leg) legs.push(leg);
        }
        // Level seams may join turned layers at different world heights.
        if (sup === "floor" && (section.kind === "grade" || section.kind === "tread") && a.y !== b.y) {
          const rise = Math.abs(b.y - a.y);
          if (section.kind === "tread" || (a.x === b.x && a.z === b.z))
            riser = Math.max(riser, rise);
          else grade = Math.max(grade, rise / horizontalDistance(a, b));
        }
        if (trackGap && sup === "none" && gap) {
          const metres = horizontalDistance(a, b);
          gap = metres < Infinity ? addMotionKeyFractions(gap, toMotionKeyFraction(metres)) : null;
        }
        secLen += step;
        if (trackSpan && sup !== "floor")
          length = length && step < Infinity ? addMotionKeyFractions(length, toMotionKeyFraction(step)) : null;
        if (sup === "holds" && step > maxStep) maxStep = step;
      }
      linkLength += secLen;
      if (sup === "holds") appendHolds(collectedHolds, pts);
      const candidates = candidatesBySupport.get(sup) ?? [];
      let depth: number | null | UnresolvedWaterDepth | undefined;
      const readDepth = (): number | null | UnresolvedWaterDepth => {
        if (depth === undefined) {
          try {
            const raw = fluidDepth?.(pts === section.points ? section : { ...section, points: pts }, link) ?? null;
            if (raw !== null && typeof raw === "object") {
              depth = raw.lower <= raw.upper
                ? new UnresolvedWaterDepth(raw.lower, raw.upper)
                : new UnresolvedWaterDepth(0, Infinity);
            } else {
              depth = raw;
            }
          } catch (error) {
            if (!(error instanceof UnresolvedWaterDepth)) throw error;
            depth = error;
          }
        }
        return depth;
      };
      const choices: ISectionChoice[] | undefined = sections ? [] : undefined;
      let matched: ICandidateManner | null = null;
      let leastFailure: { error: planLinkRoute.IError; excess: number } | null = null;

      for (const candidate of candidates) {
        const check = checkSection(
          link,
          section,
          sup,
          maxStep,
          candidate,
          dims,
          readDepth,
          body, grade, riser,
        );
        if (choices) {
          choices.push({ manner: candidate, ...(check ?? { excess: 0 }) });
          if (sup === "floor" && check === null) break;
          continue;
        }
        if (check === null) {
          matched = candidate;
          break;
        }
        if (leastFailure === null || check.excess < leastFailure.excess) {
          leastFailure = check;
        }
      }

      const part = detailed ? { metres: secLen, holds: sup === "holds" ? pts : undefined } : undefined;
      if (sections && choices) {
        sections.push({
          choices, length, part, gap,
          reset: sup === "floor" && (secLen > 0 || section.surfaceId !== null),
        });
        continue;
      }
      if (matched === null) {
        if (!worst || leastFailure!.excess > worst.excess)
          worst = { ok: false, ...leastFailure! };
        continue;
      }
      if (part) selected = { part, manner: matched, previous: selected };
      if (chosenManner === undefined || (sup !== "floor" && matched.id !== undefined)) {
        chosenManner = matched.id;
      }
    }

    // Use the same resolved path on both sides of the admission boundary.
    const length = linkLength > 0 || collectedHolds.length ? linkLength : link.length;
    if (worst) return { ...worst, failedLength: length };
    return {
      ok: true,
      excess: 0,
      ...(selected && { selected }),
      ...(sections ? { sections } : {}),
      ...(legs ? { legs } : {}),
      piece: {
        connectorId: link.connectorId,
        from: link.from,
        to: link.to,
        length,
        support: primarySupport,
        ...(chosenManner !== undefined ? { manner: chosenManner } : {}),
        ...(collectedHolds.length ? { holds: collectedHolds } : {}),
      },
    };
  }
}

function checkSection(
  link: IAutoMovieEnvironmentRouteGraph.ILink,
  section: IAutoMovieEnvironmentRouteGraph.ISection,
  support: IAutoMovieRouteManner.Support,
  maxStep: number,
  manner: ICandidateManner,
  dims: IBodyDimensions,
  readDepth: () => number | null | UnresolvedWaterDepth,
  body: IAutoMovieRoutePlan.IBody, grade: number, riser: number,
): { error: planLinkRoute.IError; excess: number } | null {
  const bodyMaxWaterDepth = body.maxWaterDepth;
  const maxAllowedDepth: number | undefined =
    support === "fluid"
      ? (manner.maxDepth ?? bodyMaxWaterDepth)
      : support === "floor" ? (bodyMaxWaterDepth ?? 0) : bodyMaxWaterDepth;
  const reading = maxAllowedDepth === undefined ? null : readDepth();
  if (reading instanceof UnresolvedWaterDepth && maxAllowedDepth !== undefined &&
      reading.lower <= maxAllowedDepth && maxAllowedDepth < reading.upper) {
    return {
      excess: Infinity,
      error: linkError(
        "depth", link.connectorId, support, manner.id ?? null, null, maxAllowedDepth,
        `Fluid depth at most ${maxAllowedDepth} m`,
        reading.message,
        "Supply a resolved depth for this section or choose a route with known clearance.",
      ),
    };
  }
  const depth = reading instanceof UnresolvedWaterDepth ? reading.lower : reading;
  // Use the inclusive limit itself for admission. Only rank a failed check
  // by subtraction. Missing or unrepresentable witnesses have no finite cost.
  function shortfall(required: number, available: number): number {
    if (required <= available) return 0;
    const gap: number = required - available;
    return gap > 0 ? gap : Infinity;
  }
  const width: number = shortfall(dims.width, section.width);
  const height: number = section.height === null ? 0 : shortfall(manner.minHeadroom, section.height);
  const reach: number = support === "holds" && manner.maxHoldReach !== undefined
    ? shortfall(maxStep, manner.maxHoldReach) : 0;
  const water: number = depth === null || maxAllowedDepth === undefined ? 0 : shortfall(depth, maxAllowedDepth);
  const slope = shortfall(grade, body.slope);
  const step = shortfall(riser, body.step);
  const excess: number = Math.max(0, width, height, reach, water, slope, step);
  if (excess === 0) return null;
  if (excess === width) {
    return {
      excess,
      error: linkError(
        "width",
        link.connectorId,
        support,
        manner.id ?? null,
        section.width,
        dims.width,
        `At least ${dims.width} m of clear width`,
        `Clear width ${section.width} m on link ${link.connectorId} is below body width ${dims.width} m.`,
        "Widen the link or route a narrower body.",
      ),
    };
  }
  if (section.height !== null && excess === height) {
    return {
      excess,
      error: linkError(
        "headroom",
        link.connectorId,
        support,
        manner.id ?? null,
        section.height,
        manner.minHeadroom,
        `At least ${manner.minHeadroom} m of clear headroom`,
        `Clear height ${section.height} m on link ${link.connectorId} is below required headroom ${manner.minHeadroom} m.`,
        "Raise the opening or provide a travel manner with lower headroom.",
      ),
    };
  }
  if (manner.maxHoldReach !== undefined && excess === reach) {
    return {
      excess,
      error: linkError(
        "hold-reach",
        link.connectorId,
        support,
        manner.id ?? null,
        maxStep,
        manner.maxHoldReach,
        `Hold spacing at most ${manner.maxHoldReach} m`,
        `Hold spacing ${maxStep} m on link ${link.connectorId} exceeds maximum reach ${manner.maxHoldReach} m.`,
        "Place holds closer together or route a body with greater hold reach.",
      ),
    };
  }
  if (depth !== null && maxAllowedDepth !== undefined && excess === water) {
    return {
      excess,
      error: linkError(
        "depth",
        link.connectorId,
        support,
        manner.id ?? null,
        depth,
        maxAllowedDepth,
        `Fluid depth at most ${maxAllowedDepth} m`,
        reading instanceof UnresolvedWaterDepth
          ? `Fluid depth on link ${link.connectorId} is at least ${depth} m, above the limit of ${maxAllowedDepth} m.`
          : `Fluid depth ${depth} m on link ${link.connectorId} exceeds maximum tolerated depth ${maxAllowedDepth} m.`,
        "Lower the fluid level or provide a travel manner tolerating greater depth.",
      ),
    };
  }
  const [kind, measured, bound] = excess === slope ? ["slope", grade, body.slope] as const :
    ["step", riser, body.step] as const;
  return {
    excess,
    error: linkError(
      kind, link.connectorId, support, manner.id ?? null, measured, bound,
      `${kind} at most ${bound}`,
      `Link ${link.connectorId} has ${kind} ${measured} outside the body's limit of ${bound}.`,
      "Choose another path or a body that can traverse this section.",
    ),
  };
}

function buildCandidates(
  body: IAutoMovieRoutePlan.IBody,
  dims: IBodyDimensions,
): Map<IAutoMovieRouteManner.Support, ICandidateManner[]> {
  const bySupport = new Map<IAutoMovieRouteManner.Support, ICandidateManner[]>();
  const explicitFloor: ICandidateManner[] = [];

  for (const manner of body.manners ?? []) {
    const candidate: ICandidateManner = {
      id: manner.id,
      support: manner.support,
      minHeadroom: manner.minHeadroom ?? dims.height,
      maxHoldReach: manner.maxHoldReach,
      maxUnsupportedSpan: manner.maxUnsupportedSpan,
      maxDepth: manner.maxDepth,
    };
    if (manner.support === "floor") {
      explicitFloor.push(candidate);
    } else {
      let list = bySupport.get(manner.support);
      if (!list) bySupport.set(manner.support, list = []);
      list.push(candidate);
    }
  }

  // Prefer upright floor traversal before lower-headroom floor manners (such as crawling).
  const uprightExplicit = explicitFloor.filter((m) => m.minHeadroom >= dims.height);
  const crouchedExplicit = explicitFloor
    .filter((m) => m.minHeadroom < dims.height)
    .sort((a, b) => b.minHeadroom - a.minHeadroom);
  const floorList: ICandidateManner[] = [
    ...uprightExplicit,
    // An optional upright manner can need more clearance than ordinary walking.
    {
      id: undefined,
      support: "floor",
      minHeadroom: dims.height,
      maxHoldReach: undefined,
      maxUnsupportedSpan: undefined,
      maxDepth: undefined,
    },
    ...crouchedExplicit,
  ];
  bySupport.set("floor", floorList);
  return bySupport;
}

function resolveEndpoint(
  endpoint: string,
  portalIndex: ReadonlyMap<string, number>,
  spacePortals: ReadonlyMap<string, readonly number[]>,
): readonly number[] {
  const direct = portalIndex.get(endpoint);
  if (direct !== undefined) return [direct];
  return spacePortals.get(endpoint) ?? [];
}

function measureBody(body: IAutoMovieRoutePlan.IBody): IBodyDimensions {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const shape of body.shapes) {
    const { position, rotation } = shape.transform;
    const { min, max } = preparePhysicalShapeBoundsFromFrame(shape)(position, rotation);
    minX = Math.min(minX, min.x);
    maxX = Math.max(maxX, max.x);
    minY = Math.min(minY, min.y);
    maxY = Math.max(maxY, max.y);
    minZ = Math.min(minZ, min.z);
    maxZ = Math.max(maxZ, max.z);
  }
  if (minX === Infinity) return { width: 0, height: 0 };
  return {
    width: Math.max(0, Math.min(maxX - minX, maxZ - minZ)),
    height: Math.max(0, maxY - minY),
  };
}

function distanceBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return hypotBinary64(b.x - a.x, b.y - a.y, b.z - a.z);
}

function isPreparedLinkRouteGraph(
  candidate: planLinkRoute.IPreparedGraph,
): candidate is ReturnType<typeof prepareLinkRouteGraph> {
  return (
    "portalIndex" in candidate &&
    "spacePortals" in candidate &&
    "outgoing" in candidate &&
    typeof (candidate as { readonly outgoing?: unknown }).outgoing === "function"
  );
}

export namespace planLinkRoute {
  /** Certified lower and upper water depth bounds in metres across a section or time interval. */
  export interface IFluidDepthBounds {
    readonly lower: number;
    readonly upper: number;
  }

  /** Scalar or interval-bounded water depth reading returned by a caller-supplied callback. */
  export type FluidDepthReading = number | IFluidDepthBounds | null;

  /** Opaque handle produced by `prepareLinkRouteGraph` for zero-rebuild repeated routing. */
  export interface IPreparedGraph {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
  }

  /** Request to route a body over a compiled environment route graph using its physical travel manners. */
  export interface IProps {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    /** Optional once-prepared route-graph handle from `prepareLinkRouteGraph(graph)`. */
    readonly prepared?: IPreparedGraph;
    /** Starting portal id or space id. */
    readonly from: string;
    /** Target portal id or space id. */
    readonly to: string;
    /** Routed body with solid shapes and optional travel manners. */
    readonly body: IAutoMovieRoutePlan.IBody;
    /** Whether this occurrence permits traversal in the retained pose. */
    readonly isAvailable?: (link: IAutoMovieEnvironmentRouteGraph.ILink) => boolean;
    /**
     * Optional dynamic site position resolver for placed parts (such as a rolling ladder),
     * returning the site's current world position in metres.
     */
    readonly resolveSite?: (ref: IAutoMovieRouteManner.ISiteRef) => IAutoMovieVector3 | null;
    /** Optional fluid depth lookup in metres (scalar or certified `[lower, upper]` interval) for route sections. */
    readonly fluidDepth?: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
    ) => FluidDepthReading;
    /** Optional callback invoked whenever the strict search inspects a link. */
    readonly onLinkOpened?: (link: IAutoMovieEnvironmentRouteGraph.ILink) => void;
  }

  /** One traversed link piece of a graph route, holding no pose and no time. */
  export interface IPiece {
    readonly connectorId: string;
    readonly from: string;
    readonly to: string;
    readonly length: number;
    readonly support: IAutoMovieRouteManner.Support;
    /** Selected manner id from {@link IAutoMovieRoutePlan.IBody.manners}, omitted for default floor traversal. */
    readonly manner?: string;
    /** Resolved world hold coordinates along `"holds"` sections, when present. */
    readonly holds?: readonly IAutoMovieVector3[];
  }

  /** Solved route over graph links. */
  export interface IRoute {
    readonly pieces: readonly IPiece[];
    readonly length: number;
  }

  /** Category of physical limit or missing capability that blocked a graph route. */
  export type ErrorKind =
    | "missing-manner"
    | "headroom"
    | "width"
    | "slope"
    | "step"
    | "gap"
    | "turning"
    | "hold-reach"
    | "unsupported-span"
    | "depth"
    | "missing-site"
    | "length"
    | "disconnected";

  /** Physical limit or missing capability that blocked a graph route. */
  export interface IError extends IAutoMovieErrorBase<"route", ErrorKind> {
    readonly connectorId: string | null;
    readonly support: IAutoMovieRouteManner.Support | null;
    readonly manner: string | null;
    readonly measured: number | null;
    readonly bound: number | null;
  }
}

interface IBodyDimensions {
  readonly width: number;
  readonly height: number;
}

interface ICandidateManner {
  readonly id: string | undefined;
  readonly support: IAutoMovieRouteManner.Support;
  readonly minHeadroom: number;
  readonly maxHoldReach: number | undefined;
  readonly maxUnsupportedSpan: number | undefined;
  readonly maxDepth: number | undefined;
}

interface ISectionChoice {
  readonly manner: ICandidateManner;
  readonly excess: number;
  readonly error?: planLinkRoute.IError;
}

interface ISectionPart {
  readonly metres: number;
  readonly holds: readonly IAutoMovieVector3[] | undefined;
}

interface ISelection {
  readonly part: ISectionPart;
  readonly manner: ICandidateManner;
  readonly previous: ISelection | undefined;
}

// A connector may change support without adding a portal. Retain its actual
// endpoint ids on each piece and reconstruct only the winning selections.
function appendReversed(
  pieces: planLinkRoute.IPiece[], link: planLinkRoute.IPiece, last: ISelection | undefined,
): void {
  let change = last;
  while (change && change.manner === last?.manner) change = change.previous;
  if (!change) {
    pieces.push(link);
    return;
  }
  const { connectorId, from, to } = link;
  while (last) {
    const manner: ICandidateManner = last.manner;
    const group: ISectionPart[] = [];
    do {
      group.push(last.part);
      last = last.previous;
    } while (last && last.manner === manner);
    const holds: IAutoMovieVector3[] = [];
    let length = 0;
    for (let i = group.length - 1; i >= 0; --i) {
      const part = group[i]!;
      length += part.metres;
      if (part.holds) appendHolds(holds, part.holds);
    }
    pieces.push({
      connectorId, from, to, length, support: manner.support,
      ...(manner.id !== undefined && { manner: manner.id }),
      ...(holds.length > 0 && { holds }),
    });
  }
}

function appendHolds(holds: IAutoMovieVector3[], points: readonly IAutoMovieVector3[]): void {
  for (const p of points) {
    const last = holds.at(-1);
    if (!last || last.x !== p.x || last.y !== p.y || last.z !== p.z) holds.push(p);
  }
}

interface IRunSection {
  readonly part: ISectionPart | undefined;
  readonly reset: boolean;
  readonly gap: IMotionKeyFraction | null;
  readonly length: IMotionKeyFraction | null;
  readonly choices: readonly ISectionChoice[];
}

interface IRun {
  readonly selected?: ISelection;
  readonly span: IMotionKeyFraction | null;
  readonly gap: IMotionKeyFraction | null;
  readonly limit: ICandidateManner | undefined;
  readonly excess: number;
  readonly error: planLinkRoute.IError | undefined;
  readonly manner?: string;
}

interface ISpanLabel extends IRun {
  readonly run: routeTurnRadius.IRun | undefined;
  readonly transfer: boolean;
  readonly portal: number;
  readonly distance: number;
  readonly order: number;
  readonly prev: ISpanLabel | undefined;
  readonly piece: planLinkRoute.IPiece | undefined;
}

function dominates(a: IRun, b: IRun): boolean {
  return a.excess <= b.excess &&
    (a.limit?.maxUnsupportedSpan ?? Infinity) >= (b.limit?.maxUnsupportedSpan ?? Infinity) &&
    (b.gap === null || (a.gap !== null && compareMotionKeyFractions(a.gap, b.gap) <= 0)) &&
    (b.span === null || (a.span !== null && compareMotionKeyFractions(a.span, b.span) <= 0));
}

function advanceRun(
  state: IRun, section: IRunSection, choice: ISectionChoice, connectorId: string, maxGap: number,
): IRun {
  const manner = choice.manner;
  const floor: boolean = manner.support === "floor";
  const span = section.reset ? MOTION_KEY_ZERO :
    state.span === null || section.length === null ? null : addMotionKeyFractions(state.span, section.length);
  const limit = section.reset ? undefined :
    !floor && (manner.maxUnsupportedSpan ?? Infinity) < (state.limit?.maxUnsupportedSpan ?? Infinity)
      ? manner : state.limit;
  let excess: number = Math.max(state.excess, choice.excess);
  let error = choice.excess > 0 && choice.excess >= state.excess ? choice.error : state.error;
  // A portal or a zero-length seam supplies no ground. The body's gap
  // measures horizontal travel, separately from a manner's 3D span.
  const gap = manner.support !== "none" ? (floor && !section.reset ? state.gap : MOTION_KEY_ZERO) :
    state.gap === null || section.gap === null ? null : addMotionKeyFractions(state.gap, section.gap);
  if (manner.support === "none" && manner.maxUnsupportedSpan === undefined && maxGap < Infinity) {
    const shortfall = gap === null ? Infinity :
      roundMotionKeyFraction(subtractMotionKeyFractions(gap, toMotionKeyFraction(maxGap)), 1);
    if (shortfall > excess) {
      excess = shortfall;
      const measured = gap === null ? Infinity : roundMotionKeyFraction(gap, 1);
      error = linkError(
        "gap", connectorId, manner.support, manner.id ?? null, measured, maxGap,
        `Gap at most ${maxGap} m`,
        `The gap crossing link ${connectorId} spans ${measured} m, above the body's limit of ${maxGap} m.`,
        "Shorten the gap or provide a supported landing.",
      );
    }
  }
  const cap = limit?.maxUnsupportedSpan;
  if (limit && cap !== undefined) {
    const gap = span === null ? Infinity :
      roundMotionKeyFraction(subtractMotionKeyFractions(span, toMotionKeyFraction(cap)), 1);
    if (gap > excess) {
      excess = gap;
      // Rank by the full breach but identify where this uninterrupted run first failed.
      if (error?.kind !== "unsupported-span" || !state.limit) {
        const measured = span === null ? Infinity : roundMotionKeyFraction(span, 1);
        error = linkError(
          "unsupported-span", connectorId, limit.support, limit.id ?? null, measured, cap,
          `Unsupported span at most ${cap} m`,
          `Unsupported span ${measured} m on link ${connectorId} exceeds maximum ${cap} m.`,
          "Shorten the unsupported span or add intermediate floor support.",
        );
      }
    }
  }
  const id = floor ? state.manner ?? manner.id : manner.id;
  return {
    span, gap, limit, excess, error, ...(id === undefined ? {} : { manner: id }),
    ...(section.part && { selected: { part: section.part, manner, previous: state.selected } }),
  };
}

interface ILinkTrial {
  readonly failedLength?: number;
  readonly selected?: ISelection;
  readonly legs?: readonly (routeTurnRadius.ILeg | null)[];
  readonly sections?: readonly IRunSection[];
  readonly ok: boolean;
  readonly piece?: planLinkRoute.IPiece;
  readonly error?: planLinkRoute.IError;
  readonly excess: number;
}

function linkError(
  kind: planLinkRoute.ErrorKind,
  connectorId: string | null,
  support: IAutoMovieRouteManner.Support | null,
  manner: string | null,
  measured: number | null,
  bound: number | null,
  expected: string,
  reason: string,
  fix: string,
): planLinkRoute.IError {
  return {
    domain: "route",
    kind,
    severity: "error",
    path: connectorId === null ? "$input.graph" : `$input.graph.links[${connectorId}]`,
    value: measured,
    expected,
    reason,
    fix,
    connectorId,
    support,
    manner,
    measured,
    bound,
  };
}
