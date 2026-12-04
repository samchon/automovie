import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionBound,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanColliderPlacement } from "../../posture/internal/prepareHumanColliderPlacement";
import { prepareHumanPostureRawTranslated } from "../../posture/internal/prepareHumanPostureRawTranslated";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareHumanGroupArticulation } from "../../perform/internal/prepareHumanGroupArticulation";
import { prepareHumanGroupTranslation } from "../../perform/internal/prepareHumanGroupTranslation";
import { prepareHumanGroupTravel } from "../../perform/internal/prepareHumanGroupTravel";
import { prepareReadHumanFrame } from "../../perform/internal/prepareReadHumanFrame";

/** Stage the planar placement and bind the final display admission of each group. */
export function prepareHumanGroupContacts(
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
  declarations: readonly IAutoMovieMotionHumanPerformance.IGroupContacts[],
): () => ReadonlyMap<
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanPerformanceState.IGroupContactSpan
> {
  const performers = new Map(
    people.map((person) => [person.performer.subject, person]),
  );
  const seen = new Set<string>();
  const groups = declarations.map((declaration, index) => {
    const axis = `groupContacts[${index}]`;
    const cast = new Map<string, IAutoMovieMotionHumanSegment.IPerson>();
    for (const subject of declaration.members) {
      const person = performers.get(subject);
      if (person === undefined || seen.has(subject))
        throw refuse(
          axis, subject, "each group member must name a distinct performer",
        );
      seen.add(subject);
      cast.set(subject, person);
    }
    if (cast.size < 3)
      throw refuse(axis, cast.size, "group contact requires at least three performers");
    let first = Infinity;
    let last = -Infinity;
    const participating = new Set<string>();
    const edges: IEdge[] = declaration.contacts.map((edge) => {
      const a = endpoint(axis, cast, edge.a);
      const b = endpoint(axis, cast, edge.b);
      if (
        a.subject === b.subject ||
        !Number.isFinite(edge.start) ||
        !Number.isFinite(edge.end) ||
        edge.start < 0 ||
        edge.end <= edge.start
      )
        throw refuse(
          axis, [edge.start, edge.end], "a contact needs two members and a positive film window",
        );
      first = Math.min(first, edge.start);
      last = Math.max(last, edge.end);
      participating.add(a.subject);
      participating.add(b.subject);
      return { a, b, start: edge.start, end: edge.end };
    });
    if (participating.size !== cast.size)
      throw refuse(axis, [...cast.keys()], "every group member needs a declared contact");
    if (declaration.anchor !== undefined)
      align(axis, cast, edges, declaration.anchor);
    return { axis, cast, edges, first, last };
  });
  return () => {
    const records = new Map<
      IAutoMovieMotionHumanSegment,
      IAutoMovieMotionInterval & {
        contacts: IAutoMovieMotionHumanPerformanceState.IGroupContact[];
      }
    >();
    for (const { axis, cast, edges, first, last } of groups) {
      const posed = new Map<string, IPlaced>();
      const endpoints = new Map<string, IEndpoint[]>(
        [...cast.keys()].map((subject) => [subject, []]),
      );
      for (const { a, b } of edges) {
        endpoints.get(a.subject)!.push(a);
        endpoints.get(b.subject)!.push(b);
      }
      for (const [subject, person] of cast) {
        const segment: IAutoMovieMotionHumanSegment = poseSpan(
          axis,
          person,
          first,
          last,
        );
        const translation: ITranslation = prepareHumanGroupTranslation(
          translationCurve(axis, person, segment, last),
          first,
        );
        const sites: readonly IEndpoint[] = endpoints.get(subject)!;
        const articulation: IArticulation | undefined = admitArticulation(
          axis,
          person,
          segment,
          sites,
          last,
        );
        const read: (time: number) => IGroupPose = prepareGroupPose(
          axis,
          person,
          segment,
          sites,
        );
        const pose: IGroupPose = read(first);
        posed.set(subject, { segment, pose, translation, articulation, read });
        records.set(segment, { start: first, end: last, contacts: [] });
      }
      const placed: IPlacedEdge[] = edges.map((edge, index) => ({
        ...edge,
        index,
        aSite: posed.get(edge.a.subject)!.pose.site(edge.a),
        bSite: posed.get(edge.b.subject)!.pose.site(edge.b),
      }));
      const participants = [...posed];
      const pairs = indexGroupContactPairs(
        participants.map(([subject]): string => subject),
        placed,
      );
      for (const [i, [a, left]] of participants.entries()) {
        const row: ReadonlyMap<number, readonly IPlacedEdge[]> = pairs[i]!;
        for (let j = i + 1; j < participants.length; ++j) {
          const [b, right] = participants[j]!;
          const pair: readonly IPlacedEdge[] = row.get(j) ?? NO_EDGES;
          admitPhases(axis, a, left, b, right, pair, first, last);
        }
      }
      for (const edge of placed) {
        const { a, b, start, end } = edge;
        append(posed.get(a.subject)!.segment, a, b, start, end);
        append(posed.get(b.subject)!.segment, b, a, start, end);
      }
    }
    return records;

    function append(
      segment: IAutoMovieMotionHumanSegment,
      own: IEndpoint,
      other: IEndpoint,
      start: number,
      end: number,
    ): void {
      records.get(segment)!.contacts.push({
        start,
        end,
        contact: {
          kind: "bear",
          load: 0,
          part: own.part,
          region: own.region,
          start: (start - segment.offset) / segment.motion.end,
          end: (end - segment.offset) / segment.motion.end,
          support: {
            kind: "person",
            type: "region",
            subject: other.subject,
            region: other.region,
          },
        },
      });
    }
  };
}

/** Index declared links by unordered cast slots and retain declaration order. */
export function indexGroupContactPairs<Link extends IGroupContactLink>(
  subjects: readonly string[],
  edges: readonly Link[],
): readonly ReadonlyMap<number, readonly Link[]>[] {
  const ordinals: Map<string, number> = new Map(
    subjects.map((subject, index) => [subject, index]),
  );
  const pairs: Map<number, Link[]>[] = subjects.map(() => new Map());
  for (const edge of edges) {
    const i: number = ordinals.get(edge.a.subject)!;
    const j: number = ordinals.get(edge.b.subject)!;
    const row: Map<number, Link[]> = pairs[Math.min(i, j)]!;
    const column: number = Math.max(i, j);
    const pair: Link[] = row.get(column) ?? [];
    if (pair.length === 0) row.set(column, pair);
    pair.push(edge);
  }
  return pairs;
}

function endpoint(
  axis: string,
  cast: ReadonlyMap<string, IAutoMovieMotionHumanSegment.IPerson>,
  input: IAutoMovieMotionHumanPerformance.IGroupContactEndpoint,
): IEndpoint {
  const body = cast.get(input.subject)?.performer.body;
  const surface = body?.surfaces.regions[input.region];
  if (body === undefined || surface === undefined)
    throw refuse(
      axis, [input.subject, input.region], "a contact must name a surface region of a group member",
    );
  const index = AutoMovieEngineBoneIndex[surface.bone];
  if (body.rest[index] === undefined)
    throw refuse(axis, input.region, "the contact region's bone must belong to the admitted rig");
  const read = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(
    surface,
  );
  return {
    ...input,
    bone: surface.bone,
    local: surface.point,
    point: (bones) => read(bones[index]!),
  };
}

/** Solve root displacements from the group sites' planar equality graph. */
function align(
  axis: string,
  cast: ReadonlyMap<string, IAutoMovieMotionHumanSegment.IPerson>,
  edges: readonly IEdge[],
  anchor: string,
): void {
  if (!cast.has(anchor)) throw refuse(axis, anchor, "the fixed actor must belong to its group");
  const poses = new Map([...cast].map(([name, person]) => {
    if (person.holds.length !== 0 || person.standing.root === null)
      throw refuse(axis, name, "aligned group members need an unheld standing entry");
    return [name, preparePoseBones(person.performer.body)(person.standing)] as const;
  }));
  const links = new Map<string, IShiftEdge[]>();
  for (const { a, b } of edges) {
    const delta = AutoMovieEngineVector3.subtract(
      a.point(poses.get(a.subject)!).point,
      b.point(poses.get(b.subject)!).point,
    );
    if (
      !Number.isFinite(delta.x) || !Number.isFinite(delta.y) || !Number.isFinite(delta.z) ||
      Math.abs(delta.y) > AutoMovieEngineFilmTolerance.SITE
    )
      throw refuse(
        axis, [a.subject, b.subject], "group alignment cannot move a planted actor vertically",
      );
    connect(a.subject, b.subject, { x: delta.x, y: 0, z: delta.z });
    connect(b.subject, a.subject, { x: -delta.x, y: 0, z: -delta.z });
  }
  const shifts = new Map<string, IAutoMovieVector3>([
    [anchor, { x: 0, y: 0, z: 0 }],
  ]);
  // Map iteration visits the next attached member once, in edge order.
  for (const [subject, shift] of shifts)
    for (const { toward, delta } of links.get(subject) ?? []) {
      const target = AutoMovieEngineVector3.add(shift, delta);
      const prior = shifts.get(toward);
      if (!Number.isFinite(target.x) || !Number.isFinite(target.z))
        throw refuse(axis, toward, "the contact placement must be finite");
      if (prior === undefined) shifts.set(toward, target);
      else if (AutoMovieEngineVector3.distance(prior, target) > AutoMovieEngineFilmTolerance.REFINEMENT)
        throw refuse(axis, [subject, toward], "the contact cycle cannot close with planar actor translations");
    }
  if (shifts.size !== cast.size)
    throw refuse(axis, anchor, "every aligned performer must connect to the fixed actor");
  for (const [subject, shift] of shifts) {
    if (shift.x === 0 && shift.z === 0) continue;
    const person = cast.get(subject)!;
    person.initial = prepareHumanPostureRawTranslated(person.initial)(
      AutoMovieEngineVector3.add(person.initial.root, shift),
    );
    const root = person.standing.root!;
    person.standing = {
      ...person.standing,
      root: {
        ...root,
        translation: AutoMovieEngineVector3.add(root.translation, shift),
      },
    };
  }

  function connect(from: string, toward: string, delta: IAutoMovieVector3): void {
    const list = links.get(from) ?? [];
    if (list.length === 0) links.set(from, list);
    list.push({ toward, delta });
  }
}

function poseSpan(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  from: number,
  to: number,
): IAutoMovieMotionHumanSegment {
  const segment = person.entered?.(from);
  if (
    segment === undefined ||
    segment !== person.entered?.(to) ||
    person.ready !== undefined ||
    segment.entryTime > from ||
    to > segment.end ||
    segment.transition !== undefined ||
    segment.anchors !== undefined ||
    segment.stops.length !== 0 ||
    person.holds.length !== 0 ||
    person.layers.length !== 0 ||
    person.overlays.length !== 0 ||
    segment.motion.limits.length !== 0 ||
    segment.motion.physical === true ||
    segment.composed.motion.inputs.length !== 0 ||
    segment.composed.motion.tracks.some((track) =>
      track.start > from || track.end <= to ||
      track.weight !== undefined || track.mask !== undefined || track.source !== undefined ||
      (track.type === "root"
        ? track.input !== undefined || track.blend === "add"
        : track.type !== "joint" || track.blend !== "replace" || track.transition === true),
    )
  )
    throw refuse(
      axis,
      person.performer.subject,
      "the contact window needs one placed span with direct root and joint writers",
    );
  return segment;
}

/** Admit only angular paths whose displayed pose follows direct prepared curves. */
function admitArticulation(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  sites: readonly IEndpoint[],
  to: number,
): IArticulation | undefined {
  const { motion } = segment.composed;
  const roots: IAutoMovieMotionHumanPreparedRoot[] = motion.tracks.filter(
    (track) => track.type === "root",
  );
  const turn: IAutoMovieMotionHumanPreparedRoot | undefined = roots.find(
    ({ rotation }) => !constantRotation(rotation),
  );
  const joints: IAutoMovieMotionHumanPreparedJoint[] = motion.tracks
    .filter((track) => track.type === "joint")
    .filter(({ angles }) => !constant(angles));
  if (turn === undefined && joints.length === 0) return undefined;
  if (
    roots.length > 1 ||
    to > segment.offset + segment.motion.end ||
    segment.motion.contacts.length !== 0 ||
    motion.contacts.length !== 0
  )
    throw refuse(axis, person.performer.subject, "an articulated group member needs an unplanted root and direct joints");
  const articulation: ReturnType<typeof prepareHumanGroupArticulation> = prepareHumanGroupArticulation(
    person.performer.body,
    turn?.rotation,
    joints,
    sites.map(({ bone, local }) => ({ bone, point: local })),
  );
  if (!articulation.success)
    throw refuse(axis, person.performer.subject, articulation.reason);
  const speeds: Map<number, Map<number, ISpeed | undefined>> = new Map();
  return {
    ...articulation,
    speed(window): ISpeed | undefined {
      const { start, end } = window;
      let ends: Map<number, ISpeed | undefined> | undefined = speeds.get(start);
      if (ends === undefined) {
        ends = new Map();
        speeds.set(start, ends);
      }
      // Only this placed role's articulation and its exact window enter the bound.
      if (!ends.has(end)) ends.set(end, articulation.speed(window));
      return ends.get(end);
    },
  };
}

/** Use the displayed pose and reuse shape bindings through preparation. */
function prepareGroupPose(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  sites: readonly IEndpoint[],
): (time: number) => IGroupPose {
  const { body, subject } = person.performer;
  const frame: ReturnType<typeof prepareReadHumanFrame> = prepareReadHumanFrame(
    person,
  );
  const demanded: Set<AutoMovieHumanoidBone> = new Set(
    body.colliders.segments.map(({ bone }) => bone as AutoMovieHumanoidBone),
  );
  for (const { bone } of sites) demanded.add(bone);
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    ...demanded,
  ]);
  const place: ReturnType<typeof prepareHumanColliderPlacement> = prepareHumanColliderPlacement(
    body,
  );
  const queries: Map<IAutoMoviePhysicalShape, IShapeQuery> = new Map();
  for (const { shapes } of body.colliders.segments)
    for (const shape of shapes)
      if (!queries.has(shape))
        queries.set(shape, { shape, bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape) });
  const last: number = person.segments.at(-1)?.end ?? Infinity;
  const representative: (t: number) => number = segment.composed.representative;
  const poses: Map<number, IGroupPose> = new Map();
  return (time): IGroupPose => {
    // The admitted span owns each read. Its representative is the display's
    // actual time when the film second lies inside the reader's clamp.
    const shown: number = time <= last ? representative(time) : time;
    const prior: IGroupPose | undefined = poses.get(shown);
    if (prior !== undefined) return prior;
    const bones: IAutoMovieResolvedBones = resolve(frame(time).pose);
    const colliders = place(bones);
    if (colliders.length === 0 || colliders.length !== body.colliders.segments.length)
      throw refuse(axis, subject, "every group member needs its complete displayed colliders");
    const shapes: IShape[] = colliders.flatMap(({ pose, bone, shapes }) =>
      shapes.map((shape): IShape => {
        const query: IShapeQuery = queries.get(shape)!;
        return { bone, pose, query, bounds: query.bounds(pose) };
      }),
    );
    let regions: Map<IEndpoint["region"], ISite> | undefined;
    let ranges: readonly IShapeRange[] | undefined;
    const current: IGroupPose = {
      shapes,
      site(endpoint): ISite {
        regions ??= new Map();
        const prior: ISite | undefined = regions.get(endpoint.region);
        if (prior !== undefined) return prior;
        const site: ISite = endpoint.point(bones);
        regions.set(endpoint.region, site);
        return site;
      },
      ranges: () => ranges ??= prepareGroupContactShapeRanges(shapes),
    };
    poses.set(shown, current);
    return current;
  };
}

function constant(curve: IAutoMovieMotionHumanPreparedCurve): boolean {
  return curve.degree === 0 && curve.times.length === 1;
}

/** A rotation vector on one cell is fixed when its higher powers vanish. */
function constantRotation(curve: IAutoMovieMotionHumanPreparedCurve): boolean {
  const stride: number = curve.degree + 1;
  if (constant(curve)) return true;
  if (curve.times.length === 2)
    return (
      curve.coefficients.length === 3 * stride &&
      curve.coefficients.every(
        (value, index): boolean =>
          index % stride === 0 ? Number.isFinite(value) : value === 0,
      )
    );
  const origins: readonly number[] | undefined = curve.origins;
  return origins !== undefined &&
    curve.coefficients.every((value): boolean => value === 0) &&
    curve.times.slice(2).every((_, cell): boolean =>
      [1, -1].some((sign): boolean =>
        origins.slice(4 * (cell + 1), 4 * (cell + 2)).every(
          (value, i): boolean => value === sign * origins[i]!,
        ),
      ),
    );
}

/** The placed root polynomial is the only moving writer for this member. */
function translationCurve(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  to: number,
): IAutoMovieMotionHumanPreparedCurve | undefined {
  const { motion } = segment.composed;
  const roots: readonly IAutoMovieMotionHumanPreparedRoot[] =
    motion.tracks.filter((track) => track.type === "root");
  const root: IAutoMovieMotionHumanPreparedRoot | undefined = roots[0];
  if (roots.length <= 1 && (root === undefined || constant(root.position)))
    return undefined;
  if (
    roots.length !== 1 ||
    root === undefined ||
    to > segment.offset + segment.motion.end ||
    segment.motion.contacts.length !== 0
  )
    throw refuse(
      axis,
      person.performer.subject,
      "a translating group member needs one unplanted prepared root over its contact span",
    );
  return root.position;
}

/** Certify each graph phase against both actors' actual relative travel. */
function admitPhases(
  axis: string,
  a: string,
  left: IPlaced,
  b: string,
  right: IPlaced,
  edges: readonly IPlacedEdge[],
  first: number,
  last: number,
): void {
  const posed: boolean = left.articulation !== undefined || right.articulation !== undefined;
  if (!posed && left.translation.keys.length === 0 && right.translation.keys.length === 0) {
    readGroupContactMargin(axis, a, left.pose, b, right.pose, edges, undefined, first);
    return;
  }
  const boundaries: number[] = [
    ...new Set([
      first,
      last,
      ...[
        ...left.translation.keys,
        ...right.translation.keys,
        ...(left.articulation?.keys ?? []),
        ...(right.articulation?.keys ?? []),
      ].filter(
        (time): boolean => first < time && time < last,
      ),
      ...edges.flatMap(({ start, end }): number[] => [start, end]),
    ]),
  ].sort((x, y): number => x - y);
  const activeAt: (start: number, end: number) => readonly IPlacedEdge[] = prepareGroupContactPhases(edges);
  let previous: readonly IPlacedEdge[] | undefined;
  let closing: IMargin | undefined;
  for (let i: number = 1; i < boundaries.length; ++i) {
    const start: number = boundaries[i - 1]!;
    const end: number = boundaries[i]!;
    const active: readonly IPlacedEdge[] = activeAt(start, end);
    const window: IAutoMovieMotionInterval = { start, end };
    const l: ISpeed | undefined = left.articulation === undefined
      ? ZERO_SPEED
      : left.articulation.speed(window);
    const r: ISpeed | undefined = right.articulation === undefined
      ? ZERO_SPEED
      : right.articulation.speed(window);
    const speed: number | undefined = !posed
      ? 0
      : l === undefined || r === undefined
        ? undefined
        : AutoMovieEngineMotionBound.chainSpeed(l.distance, [1], [r.distance]);
    const angular: number | undefined = !posed
      ? 0
      : l === undefined || r === undefined
        ? undefined
        : AutoMovieEngineMotionBound.chainSpeed(l.angle, [1], [r.angle]);
    const travel: ITravelWindow | undefined = speed === undefined
      ? undefined
      : prepareHumanGroupTravel(
          left.translation,
          right.translation,
          window,
          speed,
        );
    if (travel === undefined || angular === undefined)
      throw refuse(axis, { a, b, start, end }, "the displayed paths have no finite relative travel bound");
    const margin: IMargin = previous === active ? closing! : read(start);
    closing = read(end);
    certify(travel, angular, start, end, margin);
    previous = active;

    function read(time: number): IMargin {
      if (posed) {
        const lhs: IGroupPose = left.read(time);
        const rhs: IGroupPose = right.read(time);
        const shown: IPlacedEdge[] = active.map(
          (edge): IPlacedEdge => ({
            ...edge,
            aSite: (edge.a.subject === a ? lhs : rhs).site(edge.a),
            bSite: (edge.b.subject === a ? lhs : rhs).site(edge.b),
          }),
        );
        return readGroupContactMargin(axis, a, lhs, b, rhs, shown, undefined, time);
      }
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        right.translation.offset(time),
        left.translation.offset(time),
      );
      return readGroupContactMargin(
        axis,
        a,
        left.pose,
        b,
        right.pose,
        active,
        offset,
        time,
      );
    }

    function certify(
      travel: ITravelWindow,
      angular: number,
      from: number,
      to: number,
      margin: IMargin,
    ): void {
      const distance: number | undefined = travel.travel(from, to);
      const swing: number | undefined = angular === 0
        ? 0
        : AutoMovieEngineMotionBound.chainSpeed(
            0,
            [angular],
            [AutoMovieEngineMath.adjacentFloat64(to - from, true)],
          );
      if (distance !== undefined && swing !== undefined && distance <= margin.distance && swing <= margin.angle)
        return;
      const middle: number = from + (to - from) / 2;
      if (
        distance === undefined ||
        swing === undefined ||
        (distance <= AutoMovieEngineFilmTolerance.REFINEMENT && swing <= ANGULAR_REFINEMENT) ||
        !(from < middle && middle < to)
      )
        throw refuse(
          axis,
          { a, b, from, to, distance, swing, margin },
          "the displayed paths cannot certify the contact phase to the film resolution",
        );
      const mid: IMargin = read(middle);
      certify(travel, angular, from, middle, margin);
      certify(travel, angular, middle, to, mid);
    }
  }
}

/** Advance through successive phase windows in time order. */
export function prepareGroupContactPhases<Link extends IIndexedContactWindow>(
  edges: readonly Link[],
): (start: number, end: number) => readonly Link[] {
  if (edges.length === 0) return () => NO_EDGES;
  if (edges.length === 1) {
    const edge: Link = edges[0]!;
    return (start, end) => edge.start <= start && end <= edge.end ? edges : NO_EDGES;
  }
  const openings: Map<number, Link[]> = new Map();
  const closings: Set<number> = new Set();
  for (const edge of edges) {
    const opened: Link[] = openings.get(edge.start) ?? [];
    if (opened.length === 0) openings.set(edge.start, opened);
    opened.push(edge);
    closings.add(edge.end);
  }
  let active: readonly Link[] = NO_EDGES;
  return (start) => {
    if (closings.has(start)) active = active.filter((edge) => start < edge.end);
    const opened: readonly Link[] | undefined = openings.get(start);
    if (opened !== undefined)
      active = [...active, ...opened].sort((a, b) => a.index - b.index);
    return active;
  };
}

/** The least remaining allowance for all clearances and active contacts. */
export function readGroupContactMargin(
  axis: string,
  a: string,
  left: IGroupPose,
  b: string,
  right: IGroupPose,
  edges: readonly IPlacedEdge[],
  offset: IAutoMovieVector3 | undefined,
  time: number,
): IMargin {
  const site = AutoMovieEngineFilmTolerance.SITE;
  const skin = AutoMovieEngineFilmTolerance.SELF;
  let margin: number = Infinity;
  let facing: number = Infinity;
  const material = new Map<IPlacedEdge, number>();
  const shifted: (IShapeBounds | undefined)[] = [];
  const ranges: readonly IShapeRange[] = right.shapes.length < 2 * SHAPES_PER_RANGE
    ? []
    : right.ranges();
  const placedRanges: readonly IShapeRange[] = offset === undefined
    ? ranges
    : ranges.map(({ start, end, bounds }) => ({
        start,
        end,
        bounds: bounds === undefined ? undefined : finiteBounds(translateBounds(bounds, offset)),
      }));
  const separation: number = edges.length === 0 ? 0 : site;
  for (const x of left.shapes) {
    if (placedRanges.length === 0) readRange(x, 0, right.shapes.length);
    else for (const { start, end, bounds } of placedRanges) {
      if (bounds !== undefined) {
        const lower: number = axisGap(x.bounds, bounds);
        // A union's axis gap bounds every leaf gap from below, also after
        // translating both extrema by the same offset. Every skipped leaf
        // would take the separated branch and leave the minimum as it is.
        if (lower > separation && lower + skin >= margin) continue;
      }
      readRange(x, start, end);
    }
  }
  for (const edge of edges) {
    const { aSite, bSite } = edge;
    const [p, q]: readonly [ISite, ISite] = edge.b.subject === b
      ? [aSite, bSite]
      : [bSite, aSite];
    const distance: number = AutoMovieEngineVector3.distance(
      p.point,
      offset === undefined
        ? q.point
        : AutoMovieEngineVector3.add(q.point, offset),
    );
    const dot: number = AutoMovieEngineVector3.dot(p.normal, q.normal);
    if (
      !Number.isFinite(distance) ||
      distance > site ||
      !(dot < 0)
    )
      throw refuse(
        axis, { a, b, time, distance }, "the displayed contact points must coincide and face each other",
      );
    const held: number | undefined = material.get(edge);
    if (held === undefined)
      throw refuse(
        axis, { a, b, time }, "the named regions have no corresponding material contact",
      );
    margin = Math.min(margin, held, site - distance);
    if (offset === undefined)
      // The change of the dot of two unit normals is bounded by their total
      // angle travelled. Use that margin without taking an inverse cosine.
      facing = Math.min(facing, AutoMovieEngineMath.adjacentFloat64(-dot, false));
  }
  return { distance: margin, angle: facing };

  function readRange(x: IShape, start: number, end: number): void {
    for (let i: number = start; i < end; ++i) {
      const y: IShape = right.shapes[i]!;
      const yBounds: IShapeBounds = offset === undefined
        ? y.bounds
        : shifted[i] ??= translateBounds(y.bounds, offset);
      const gap: number = axisGap(x.bounds, yBounds);
      const matching: readonly IPlacedEdge[] = gap <= site && edges.length !== 0
        ? edges.filter((edge): boolean => matches(edge, x, y))
        : NO_EDGES;
      if (gap > 0 && matching.length === 0) {
        margin = Math.min(margin, gap + skin);
        continue;
      }
      const shapeA: ShapeContact = x.query.prepared ??= AutoMovieEnginePhysics.prepareShapeContact(x.query.shape);
      const shapeB: ShapeContact = y.query.prepared ??= AutoMovieEnginePhysics.prepareShapeContact(y.query.shape);
      const distance = AutoMovieEnginePhysics.readShapePairContact(
        shapeA,
        shapeB,
        x.pose,
        offset === undefined
          ? y.pose
          : {
              ...y.pose,
              position: AutoMovieEngineVector3.add(y.pose.position, offset),
            },
        [x.bounds, yBounds],
      ).distance;
      if (!Number.isFinite(distance) || distance < -skin)
        throw refuse(
          axis,
          {
            first: { subject: a, bone: x.bone, shape: x.query.shape.id, position: x.pose.position },
            second: { subject: b, bone: y.bone, shape: y.query.shape.id },
            time,
            distance,
          },
          "the placed bodies interpenetrate beyond the film bound or have no certified gap",
        );
      margin = Math.min(margin, distance + skin);
      if (distance <= site)
        for (const edge of matching) {
          const p = edge.a.subject === a ? edge.aSite : edge.bSite;
          const q = edge.a.subject === a ? edge.bSite : edge.aSite;
          if (onSurface(p, x.pose, shapeA) && onSurface(q, y.pose, shapeB))
            material.set(edge, Math.max(material.get(edge) ?? 0, site - distance));
        }
    }
  }

  function matches(edge: IEdge, x: IShape, y: IShape): boolean {
    return edge.a.subject === a
      ? edge.a.bone === x.bone && edge.b.bone === y.bone
      : edge.b.bone === x.bone && edge.a.bone === y.bone;
  }
}

/** Keep adjacent shapes together so a bound cannot reorder material witnesses. */
export function prepareGroupContactShapeRanges(
  shapes: readonly Pick<IShape, "bounds">[],
): readonly IShapeRange[] {
  const ranges: IShapeRange[] = [];
  for (let start: number = 0; start < shapes.length; start += SHAPES_PER_RANGE) {
    const end: number = Math.min(start + SHAPES_PER_RANGE, shapes.length);
    let bounds: IShapeBounds | undefined = end - start > 1
      ? finiteBounds(shapes[start]!.bounds)
      : undefined;
    for (let i: number = start + 1; i < end && bounds !== undefined; ++i) {
      const next: IShapeBounds | undefined = finiteBounds(shapes[i]!.bounds);
      bounds = next === undefined ? undefined : {
        min: {
          x: Math.min(bounds.min.x, next.min.x),
          y: Math.min(bounds.min.y, next.min.y),
          z: Math.min(bounds.min.z, next.min.z),
        },
        max: {
          x: Math.max(bounds.max.x, next.max.x),
          y: Math.max(bounds.max.y, next.max.y),
          z: Math.max(bounds.max.z, next.max.z),
        },
      };
    }
    ranges.push({ start, end, bounds });
  }
  return ranges;
}

function translateBounds(bounds: IShapeBounds, offset: IAutoMovieVector3): IShapeBounds {
  return {
    min: AutoMovieEngineVector3.add(bounds.min, offset),
    max: AutoMovieEngineVector3.add(bounds.max, offset),
  };
}

/** Leave indeterminate or inverted extrema to the original leaf reads. */
function finiteBounds(bounds: IShapeBounds): IShapeBounds | undefined {
  const { min, max } = bounds;
  return -Infinity < min.x && min.x <= max.x && max.x < Infinity &&
    -Infinity < min.y && min.y <= max.y && max.y < Infinity &&
    -Infinity < min.z && min.z <= max.z && max.z < Infinity
    ? bounds
    : undefined;
}

function onSurface(
  site: ISite,
  pose: IAutoMovieRigidTransform,
  shape: ShapeContact,
): boolean {
  const contact = shape.nearest(pose, site.point, site.point);
  return Math.abs(contact.distance) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineVector3.dot(contact.normal, site.normal) > 0;
}

function axisGap(
  a: IAutoMoviePhysicalShapeBounds.IResult,
  b: IAutoMoviePhysicalShapeBounds.IResult,
): number {
  return Math.max(
    b.min.x - a.max.x,
    a.min.x - b.max.x,
    b.min.y - a.max.y,
    a.min.y - b.max.y,
    b.min.z - a.max.z,
    a.min.z - b.max.z,
  );
}

function refuse(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage each performer on a certifiable path with clear bodies and coincident sites through its contact windows",
  });
}

interface IEndpoint extends IAutoMovieMotionHumanPerformance.IGroupContactEndpoint {
  bone: AutoMovieHumanoidBone;
  local: IAutoMovieVector3;
  point: (bones: IAutoMovieResolvedBones) => ISite;
}

interface IEdge extends IAutoMovieMotionHumanPerformance.IGroupContact {
  a: IEndpoint;
  b: IEndpoint;
}

interface IGroupContactLink {
  a: { subject: string };
  b: { subject: string };
}

interface IIndexedContactWindow extends IAutoMovieMotionInterval {
  index: number;
}

interface IPlacedEdge extends IEdge {
  index: number;
  aSite: ISite;
  bSite: ISite;
}

interface ISite {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

interface IShiftEdge {
  toward: string;
  delta: IAutoMovieVector3;
}

interface IPlaced {
  segment: IAutoMovieMotionHumanSegment;
  pose: IGroupPose;
  translation: ITranslation;
  articulation: IArticulation | undefined;
  read: (time: number) => IGroupPose;
}

interface IGroupPose {
  shapes: readonly IShape[];
  site: (endpoint: IEndpoint) => ISite;
  ranges: () => readonly IShapeRange[];
}

type ITranslation = ReturnType<typeof prepareHumanGroupTranslation>;
type ITravelWindow = NonNullable<ReturnType<typeof prepareHumanGroupTravel>>;
type IArticulation = Extract<ReturnType<typeof prepareHumanGroupArticulation>, { success: true }>;
type ISpeed = NonNullable<ReturnType<IArticulation["speed"]>>;

interface IMargin {
  distance: number;
  angle: number;
}

interface IShape {
  bone: AutoMovieHumanoidBone;
  pose: IAutoMovieRigidTransform;
  query: IShapeQuery;
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
}

interface IShapeRange {
  start: number;
  end: number;
  bounds: IShapeBounds | undefined;
}

interface IShapeQuery {
  shape: IAutoMoviePhysicalShape;
  bounds: (pose: IAutoMovieRigidTransform) => IAutoMoviePhysicalShapeBounds.IResult;
  prepared?: ShapeContact;
}

type ShapeContact = ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
type IShapeBounds = IAutoMoviePhysicalShapeBounds.IResult;

const NO_EDGES: readonly never[] = [];
const SHAPES_PER_RANGE: number = 4;
const ZERO_SPEED: ISpeed = { distance: 0, angle: 0 };
const ANGULAR_REFINEMENT: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * (Math.PI / 180);
