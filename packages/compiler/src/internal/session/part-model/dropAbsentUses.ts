import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
  IAutoMoviePartAssembly,
  IAutoMoviePartRef,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCouplingTie,
  IAutoMovieRigLoose,
  IAutoMovieRigRelation,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import type { IDroppedAssembly } from "./IDroppedAssembly";

/**
 * Leave out of an assembly whatever rests on a use, join, site, channel, line or light
 * that no choice lets stand: dependent joins, seams, guides, public exports, controls,
 * outputs, fragments and rig clauses.
 *
 * Undeclared names are never pruned, so downstream assembly validation continues to report
 * genuine reference errors.
 */
export function dropAbsentUses(
  assembly: IAutoMoviePartAssembly,
  dropped: ReadonlySet<string> | IDroppedAssembly,
): IAutoMoviePartAssembly {
  const info: IDroppedAssembly = "uses" in dropped
    ? dropped
    : {
        uses: dropped,
        joints: new Set(),
        sites: new Set(),
        channels: new Set(),
        lines: new Set(),
        lights: new Set(),
      };
  const absent: ReadonlySet<string> = info.uses;
  const stands = (ref: { readonly use: string }): boolean => !absent.has(ref.use);
  const droppedFor = (
    ref: IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef,
    direct: ReadonlyMap<string, ReadonlySet<string>> | undefined,
    perCopy: ReadonlyMap<string, ReadonlyMap<string, ReadonlySet<string>>> | undefined,
  ): boolean => {
    if (!("each" in ref) && ref.key !== undefined) {
      if (perCopy?.get(ref.use)?.get(ref.key)?.has(ref.name)) return true;
    }
    return direct?.get(ref.use)?.has(ref.name) === true;
  };
  const portStands = (ref: IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef): boolean =>
    stands(ref) && !droppedFor(ref, info.childPorts, info.childCopyPorts);
  const siteRefStands = (ref: IAutoMoviePartRef | IAutoMoviePartAssembly.ICourseRef): boolean =>
    stands(ref) && !droppedFor(ref, info.childSites, info.childCopySites);
  const controlRefStands = (ref: IAutoMoviePartRef): boolean =>
    stands(ref) && !droppedFor(ref, info.childControls, info.childCopyControls);
  const boundaryRefStands = (ref: IAutoMoviePartRef): boolean =>
    stands(ref) && !droppedFor(ref, info.childBoundaries, info.childCopyBoundaries);
  const bandRefStands = (ref: IAutoMoviePartRef): boolean =>
    stands(ref) && !droppedFor(ref, info.childBands, info.childCopyBands);

  const { ports, sites, boundaries, bands, seams, guides, controls, joins, lights, lines, outputs, webs, covers, fragments, rig, balance, ...rest } =
    assembly;
  const joined = keep(joins, ({ from, to }) => portStands(from) && portStands(to));
  const keptPorts = ports && keep(ports, (ref) => portStands(ref));
  const keptLights = lights && keep(lights, (light) => portStands(light.at));
  const keptSites = sites && keep(sites, (ref) => siteRefStands(ref));
  const keptLines = lines && keep(lines, (line) =>
    portStands(line.from.at) && portStands(line.to.at) &&
    (line.through === undefined || line.through.every((pass) => portStands(pass.at.at))),
  );
  const keptBalance: IAutoMoviePartAssembly["balance"] = (() => {
    if (balance === undefined) return undefined;
    if (!portStands(balance.at)) return undefined;
    const against = balance.against.filter((id) => !absent.has(id));
    if (balance.against.length > 0 && against.length === 0) return undefined;
    return against.length === balance.against.length ? balance : { ...balance, against };
  })();

  // A join stands unless it was dropped from `joins` by an absent use/port or dropped as an
  // articulated join by a choice without being replaced by an active articulated join.
  const isArticulated = (id: string): boolean => {
    const entry = Object.hasOwn(joined, id) ? joined[id] : undefined;
    return entry !== undefined && entry.type !== "fixed";
  };
  const hasAliveLink = (id: string): boolean => isArticulated(id) || id === assembly.base;
  const hasAliveSite = (id: string): boolean => keptSites !== undefined && Object.hasOwn(keptSites, id);
  const jointDropped = (id: string): boolean =>
    (Object.hasOwn(joins, id) && !Object.hasOwn(joined, id)) ||
    (info.joints.has(id) && !isArticulated(id));
  const siteDropped = (id: string): boolean =>
    (sites !== undefined && Object.hasOwn(sites, id) && !hasAliveSite(id)) ||
    (info.sites.has(id) && !hasAliveSite(id));
  const lineDropped = (id: string): boolean =>
    (lines !== undefined && Object.hasOwn(lines, id) && !(keptLines !== undefined && Object.hasOwn(keptLines, id))) ||
    (info.lines.has(id) && !(keptLines !== undefined && Object.hasOwn(keptLines, id)));
  const lightDropped = (id: string): boolean =>
    (lights !== undefined && Object.hasOwn(lights, id) && !(keptLights !== undefined && Object.hasOwn(keptLights, id))) ||
    (info.lights.has(id) && !(keptLights !== undefined && Object.hasOwn(keptLights, id)));

  const activeChannels: ReadonlySet<string> = new Set(
    ((rig as IAutoMovieModelRig | undefined)?.channels ?? []).map(({ id }) => id),
  );
  const channelDropped = (id: string): boolean =>
    info.channels.has(id) && !activeChannels.has(id);
  const keptControls = controls && keep(controls, (control) =>
    "use" in control
      ? controlRefStands(control)
      : "joint" in control
        ? !jointDropped(control.joint)
        : !channelDropped(control.channel),
  );
  const hasAliveControl = (id: string): boolean =>
    keptControls !== undefined && Object.hasOwn(keptControls, id);
  const controlDropped = (id: string): boolean =>
    (controls !== undefined && Object.hasOwn(controls, id) && !hasAliveControl(id)) ||
    (info.controls?.has(id) === true && !hasAliveControl(id));
  const hasAliveChildContact = (use: string, contact: string): boolean => {
    const childUse = Object.hasOwn(assembly.uses, use) ? assembly.uses[use] : undefined;
    if (childUse === undefined || childUse.part.type === "reference") return false;
    const childPart = childUse.part;
    return (
      (childPart.sites !== undefined && Object.hasOwn(childPart.sites, contact)) ||
      (childPart.ports !== undefined && Object.hasOwn(childPart.ports, contact))
    );
  };
  const childContactDropped = (use: string, contact: string): boolean => {
    const droppedSite: boolean = info.childSites?.get(use)?.has(contact) === true;
    const droppedPort: boolean = info.childPorts?.get(use)?.has(contact) === true;
    if (!droppedSite && !droppedPort) return false;
    return !hasAliveChildContact(use, contact);
  };

  const keptRig: IAutoMoviePartAssembly["rig"] = rig
    ? pruneRig(rig, {
        absent,
        jointDropped,
        siteDropped,
        controlDropped,
        channelDropped,
        lineDropped,
        childContactDropped,
        droppedSharesSeed: info.shares,
        droppedEndsSeed: info.ends,
        droppedLooseSeed: info.loose,
        hasAliveLink,
        hasAliveSite,
        hasAliveControl,
        hasAliveCoord: (id: string): boolean => isArticulated(id) || activeChannels.has(id),
      })
    : undefined;

  return {
    ...rest,
    joins: joined,
    ...(keptBalance !== undefined && { balance: keptBalance }),
    ...(keptPorts && { ports: keptPorts }),
    ...(keptSites && { sites: keptSites }),
    ...(boundaries && { boundaries: keep(boundaries, boundaryRefStands) }),
    ...(bands && {
      bands: keep(bands, (band) => "use" in band
        ? bandRefStands(band)
        : portStands(band.at) &&
          (typeof band.radius === "object" && band.radius !== null && "use" in band.radius
            ? portStands(band.radius)
            : true) &&
          ("use" in band.axis ? controlRefStands(band.axis) : !jointDropped(band.axis.joint))),
    }),
    ...(webs && {
      webs: keep(webs, (web) => web.lines.every((line) => line.every(({ at }) => portStands(at)))),
    }),
    ...(covers && {
      covers: Object.fromEntries(Object.entries(covers).flatMap(([name, cover]) => {
        // Only omit sectors removed by a choice. Empty and misspelled declarations still need validation.
        const parts = cover.parts.filter((part) => !absent.has(part));
        if (parts.length === cover.parts.length) return [[name, cover] as const];
        return parts.length ? [[name, { ...cover, parts }] as const] : [];
      })),
    }),
    ...(seams && { seams: seams.filter(({ a, b }) => boundaryRefStands(a) && boundaryRefStands(b)) }),
    ...(guides && { guides: guides.filter(({ a, b }) => portStands(a) && portStands(b)) }),
    ...(keptLights && { lights: keptLights }),
    ...(keptLines && { lines: keptLines }),
    ...(fragments && {
      fragments: fragments.flatMap((fragment) => {
        const uses = fragment.uses.filter((use) => !absent.has(typeof use === "string" ? use : use.use));
        if (fragment.uses.length && !uses.length) return [];
        return [{
          ...fragment,
          uses,
          ...(fragment.sites && {
            sites: fragment.sites.filter((id) => !siteDropped(id)),
          }),
        }];
      }),
    }),
    ...(outputs && {
      outputs: outputs.filter(({ channel, to }) => {
        if (channelDropped(channel)) return false;
        if ("part" in to && typeof to.part === "string")
          return !absent.has(to.part) && !lineDropped(to.part);
        if (to.type === "light")
          return !lightDropped(to.light);
        return true;
      }),
    }),
    ...(keptControls && { controls: keptControls }),
    ...(rig && { rig: keptRig }),
  };
}

interface IRigDropChecks {
  readonly absent: ReadonlySet<string>;
  readonly jointDropped: (id: string) => boolean;
  readonly siteDropped: (id: string) => boolean;
  readonly controlDropped: (id: string) => boolean;
  readonly channelDropped: (id: string) => boolean;
  readonly lineDropped: (id: string) => boolean;
  readonly childContactDropped: (use: string, contact: string) => boolean;
  readonly droppedSharesSeed?: ReadonlySet<string>;
  readonly droppedEndsSeed?: ReadonlySet<string>;
  readonly droppedLooseSeed?: ReadonlySet<string>;
  readonly hasAliveLink: (id: string) => boolean;
  readonly hasAliveSite: (id: string) => boolean;
  readonly hasAliveControl: (id: string) => boolean;
  readonly hasAliveCoord: (id: string) => boolean;
}

/**
 * Prune rig entries that reference choice-dropped joints, sites, channels, uses or lines,
 * leaving undeclared names intact so `stateAssemblyRig` still reports genuine reference errors.
 */
function pruneRig(
  boundRig: NonNullable<IAutoMoviePartAssembly["rig"]>,
  checks: IRigDropChecks,
): NonNullable<IAutoMoviePartAssembly["rig"]> {
  const rig = boundRig as IAutoMovieModelRig;
  const {
    absent,
    jointDropped,
    siteDropped,
    controlDropped,
    channelDropped,
    lineDropped,
    childContactDropped,
    droppedSharesSeed,
    droppedEndsSeed,
    droppedLooseSeed,
    hasAliveLink,
    hasAliveSite,
    hasAliveControl,
    hasAliveCoord,
  } = checks;
  const droppedShares: Set<string> = new Set(droppedSharesSeed);
  const droppedEnds: Set<string> = new Set(droppedEndsSeed);
  const droppedLoose: Set<string> = new Set(droppedLooseSeed);

  // 1. Shares: prune shares whose parts reference a dropped coordinate (checking surviving namespaces).
  const aliveShares: Set<string> = new Set();
  const coordNameDropped = (id: string): boolean => {
    const anyDropped: boolean =
      jointDropped(id) || channelDropped(id) || droppedShares.has(id);
    if (!anyDropped) return false;
    return !(hasAliveCoord(id) || aliveShares.has(id));
  };
  const coordDropped = (coord: IAutoMovieRigCoordinate): boolean => coordNameDropped(coord.of);
  const linkDropped = (id: string): boolean => jointDropped(id) || absent.has(id);
  const bodyDropped = (id: string): boolean => jointDropped(id) || absent.has(id);
  /**
   * Enclosing-scope frame reference (joint/link, site or driving control, as in `loop`
   * couplings, landmark sources and `IAutoMovieModelAnchor.contact` with `part: null`):
   * prune only when the name was choice-dropped AND no surviving link, site or control
   * still bears that name.
   */
  const frameRefDropped = (id: string): boolean =>
    (linkDropped(id) || siteDropped(id) || controlDropped(id)) &&
    !hasAliveLink(id) &&
    !hasAliveSite(id) &&
    !hasAliveControl(id);

  const keptShares = rig.shares?.filter((share) => {
    const ok: boolean = share.parts.every((part) => !coordDropped(part.coordinate));
    if (ok) {
      aliveShares.add(share.id);
      droppedShares.delete(share.id);
    } else {
      droppedShares.add(share.id);
    }
    return ok;
  });

  // 2. Couplings: prune any coupling referencing a dropped coordinate, link, site, use or line.
  const keptCouplings = rig.couplings?.filter((coupling) =>
    !couplingDropped(coupling, coordDropped, linkDropped, frameRefDropped, childContactDropped, absent, lineDropped),
  );

  // 3. Coordinates: prune entries for dropped coordinates or rangeBy coordinates.
  const keptCoordinates = rig.coordinates?.filter(
    (row) => !coordDropped(row.coordinate) && (row.rangeBy === undefined || !coordDropped(row.rangeBy.coordinate)),
  );

  const keptRestPairs = rig.restPairs?.filter(({ from, to }) =>
    (!siteDropped(from) || hasAliveSite(from)) && (!siteDropped(to) || hasAliveSite(to)));

  // 4. Ends: prune ends whose `from` link, `site`, or `bend.joint` was dropped.
  const aliveEnds: Set<string> = new Set();
  const keptEnds = rig.ends?.filter((end) => {
    const ok: boolean =
      !linkDropped(end.from) &&
      !siteDropped(end.site) &&
      (end.bend === undefined || !linkDropped(end.bend.joint));
    if (ok) {
      aliveEnds.add(end.id);
      droppedEnds.delete(end.id);
    } else {
      droppedEnds.add(end.id);
    }
    return ok;
  });
  const endDropped = (id: string): boolean => droppedEnds.has(id) && !aliveEnds.has(id);

  // 5. Carriers: prune carriers whose link was dropped or whose ends were all dropped.
  const keptCarriers = rig.carriers?.flatMap((carrier) => {
    if (linkDropped(carrier.link)) return [];
    const ends = carrier.ends.filter((id) => !endDropped(id));
    if (carrier.ends.length > 0 && ends.length === 0) return [];
    return [{ ...carrier, ends }];
  });

  // 6. Loose parts: prune entries referencing absent uses or dropped links/joints, then cascade `over`.
  const aliveLoose: Set<string> = new Set();
  const looseFirstPass = rig.loose?.flatMap((row): readonly IAutoMovieRigLoose[] => {
    if (row.type === "joints") {
      const joints = row.joints.filter((id) => !linkDropped(id));
      if (row.joints.length > 0 && joints.length === 0) {
        droppedLoose.add(row.id);
        return [];
      }
      aliveLoose.add(row.id);
      droppedLoose.delete(row.id);
      return [{ ...row, joints }];
    }
    if (row.parts === undefined && absent.has(row.id)) {
      droppedLoose.add(row.id);
      return [];
    }
    if (row.fixed.some((one) => linkDropped(one.link))) {
      droppedLoose.add(row.id);
      return [];
    }
    const parts = row.parts?.filter((id) => !absent.has(id));
    if (row.parts !== undefined && row.parts.length > 0 && parts!.length === 0) {
      droppedLoose.add(row.id);
      return [];
    }
    const carries = row.carries?.filter((one) => !absent.has(one.part));
    aliveLoose.add(row.id);
    droppedLoose.delete(row.id);
    return [{
      ...row,
      ...(parts !== undefined && { parts }),
      ...(carries !== undefined && { carries }),
    }];
  });
  const looseDropped = (id: string): boolean => droppedLoose.has(id) && !aliveLoose.has(id);
  const keptLoose = looseFirstPass?.map((row) =>
    row.type === "sheet" && row.over !== undefined
      ? { ...row, over: row.over.filter((id) => !looseDropped(id)) }
      : row,
  );

  // 7. Relations: prune `apart`/`inside`/`covered` entries referencing dropped bodies or sites.
  const keptRelations = rig.relations?.flatMap((row): readonly IAutoMovieRigRelation[] => {
    switch (row.type) {
      case "apart": {
        const a = row.a.filter((id) => !bodyDropped(id));
        const b = row.b.filter((id) => !bodyDropped(id));
        if ((row.a.length > 0 && a.length === 0) || (row.b.length > 0 && b.length === 0)) return [];
        return [{ ...row, a, b }];
      }
      case "inside": {
        const group = row.group.filter((id) => !bodyDropped(id));
        const volume = row.volume.filter((id) => !bodyDropped(id));
        if ((row.group.length > 0 && group.length === 0) || (row.volume.length > 0 && volume.length === 0))
          return [];
        return [{ ...row, group, volume }];
      }
      case "covered":
        return siteDropped(row.of) || siteDropped(row.on) ? [] : [row];
    }
  });

  // 8. Landmarks: prune points referencing choice-dropped joints/sites unless a surviving counterpart stands.
  const keptLandmarks = rig.landmarks?.flatMap((set) => {
    const points = set.points.filter((point) =>
      point.source.every((src) => src.type === "surface" || !frameRefDropped(src.joint)),
    );
    if (set.points.length > 0 && points.length === 0) return [];
    return [{ ...set, points }];
  });

  // 9. Sounds: prune entries referencing dropped coordinates.
  const keptSounds = rig.sounds?.flatMap((row) => {
    const values = row.values.filter((value) => !coordDropped(value));
    if (row.values.length > 0 && values.length === 0) return [];
    return [{ ...row, values }];
  });

  // 10. Symmetries: prune pairs and value entries naming dropped joints/sites/channels/shares/ends/loose,
  // preserving pairs when a surviving namespace (e.g. channel or site after joint drop) still matches both ends.
  const hasAliveCoordinate = (id: string): boolean => hasAliveCoord(id) || aliveShares.has(id);
  const symPairDropped = ({ from, to, of }: IAutoMovieRigSymmetry.IPart): boolean => {
    if (of === "coordinate") {
      return coordNameDropped(from) || coordNameDropped(to);
    }
    if (of === "end") return endDropped(from) || endDropped(to);
    if (of === "frame") {
      const anyDropped: boolean =
        linkDropped(from) || siteDropped(from) || looseDropped(from) ||
        linkDropped(to) || siteDropped(to) || looseDropped(to);
      if (!anyDropped) return false;
      const survivingFrame: boolean =
        (hasAliveLink(from) && hasAliveLink(to)) ||
        (hasAliveSite(from) && hasAliveSite(to)) ||
        (aliveLoose.has(from) && aliveLoose.has(to));
      return !survivingFrame;
    }
    const anyDropped: boolean =
      jointDropped(from) || channelDropped(from) || droppedShares.has(from) || siteDropped(from) || endDropped(from) || looseDropped(from) ||
      jointDropped(to) || channelDropped(to) || droppedShares.has(to) || siteDropped(to) || endDropped(to) || looseDropped(to);
    if (!anyDropped) return false;
    const anySurvivingKind: boolean =
      (hasAliveCoordinate(from) && hasAliveCoordinate(to)) ||
      (hasAliveLink(from) && hasAliveLink(to)) ||
      (hasAliveSite(from) && hasAliveSite(to)) ||
      (aliveLoose.has(from) && aliveLoose.has(to)) ||
      (aliveEnds.has(from) && aliveEnds.has(to));
    return !anySurvivingKind;
  };
  const keptSymmetries = rig.symmetries?.flatMap((row): readonly IAutoMovieRigSymmetry[] => {
    const droppedPairNames: Set<string> = new Set();
    const parts = row.parts.filter((pair) => {
      const drop: boolean = symPairDropped(pair);
      if (drop) {
        droppedPairNames.add(pair.from);
        droppedPairNames.add(pair.to);
      }
      return !drop;
    });
    const values = row.values.filter((value) => !coordDropped(value.coordinate));
    if (
      (row.parts.length > 0 && parts.length === 0) &&
      values.length === 0
    )
      return [];
    const survivingPairNames: ReadonlySet<string> = new Set(
      parts.flatMap(({ from, to }) => [from, to]),
    );
    const preferred = row.preferred?.filter(
      (id) => !droppedPairNames.has(id) || survivingPairNames.has(id),
    );
    return [{
      ...row,
      parts,
      values,
      ...(preferred !== undefined && { preferred }),
    }];
  });

  return {
    ...rig,
    ...(keptShares !== undefined && { shares: keptShares }),
    ...(keptCouplings !== undefined && { couplings: keptCouplings }),
    ...(keptCoordinates !== undefined && { coordinates: keptCoordinates }),
    ...(keptEnds !== undefined && { ends: keptEnds }),
    ...(keptRestPairs !== undefined && { restPairs: keptRestPairs }),
    ...(keptCarriers !== undefined && { carriers: keptCarriers }),
    ...(keptLoose !== undefined && { loose: keptLoose }),
    ...(keptRelations !== undefined && { relations: keptRelations }),
    ...(keptLandmarks !== undefined && { landmarks: keptLandmarks }),
    ...(keptSounds !== undefined && { sounds: keptSounds }),
    ...(keptSymmetries !== undefined && { symmetries: keptSymmetries }),
  } as IAutoMovieModelDeclaration.IBind<IAutoMovieModelRig, string>;
}

function tieDropped(
  tie: IAutoMovieRigCouplingTie,
  coordDropped: (coord: IAutoMovieRigCoordinate) => boolean,
): boolean {
  return tie.while !== undefined && tie.while.some(({ coordinate }) => coordDropped(coordinate));
}

function anchorDropped(
  anchor: IAutoMovieModelAnchor,
  absent: ReadonlySet<string>,
  frameRefDropped: (id: string) => boolean,
  childContactDropped: (use: string, contact: string) => boolean,
): boolean {
  if (anchor.part === null) {
    if (anchor.contact !== undefined && frameRefDropped(anchor.contact)) return true;
  } else {
    const use: string = typeof anchor.part === "string" ? anchor.part : anchor.part.path[0];
    if (absent.has(use)) return true;
    if (anchor.contact !== undefined && childContactDropped(use, anchor.contact)) return true;
  }
  if (anchor.nearest !== undefined && anchorDropped(anchor.nearest, absent, frameRefDropped, childContactDropped))
    return true;
  if (anchor.touch !== undefined && anchorDropped(anchor.touch.about, absent, frameRefDropped, childContactDropped))
    return true;
  if (anchor.until !== undefined && anchorDropped(anchor.until.plane, absent, frameRefDropped, childContactDropped))
    return true;
  if (
    anchor.facing?.along !== undefined &&
    typeof anchor.facing.along === "object" &&
    "to" in anchor.facing.along &&
    anchorDropped(anchor.facing.along.to, absent, frameRefDropped, childContactDropped)
  )
    return true;
  if (
    anchor.spread !== undefined &&
    "to" in anchor.spread &&
    anchorDropped(anchor.spread.to, absent, frameRefDropped, childContactDropped)
  )
    return true;
  if (anchor.cast !== undefined) {
    if (anchorDropped(anchor.cast.from, absent, frameRefDropped, childContactDropped)) return true;
    if (
      anchor.cast.toward !== undefined &&
      "to" in anchor.cast.toward &&
      anchorDropped(anchor.cast.toward.to, absent, frameRefDropped, childContactDropped)
    )
      return true;
    const stops = anchor.cast.stop === undefined || typeof anchor.cast.stop === "string"
      ? []
      : Array.isArray(anchor.cast.stop)
        ? anchor.cast.stop
        : [anchor.cast.stop];
    for (const stop of stops) {
      const sub: IAutoMovieModelAnchor = "plane" in stop ? stop.plane : stop.from;
      if (anchorDropped(sub, absent, frameRefDropped, childContactDropped)) return true;
    }
  }
  return false;
}

function couplingDropped(
  coupling: IAutoMovieModelCoupling,
  coordDropped: (coord: IAutoMovieRigCoordinate) => boolean,
  linkDropped: (id: string) => boolean,
  frameRefDropped: (id: string) => boolean,
  childContactDropped: (use: string, contact: string) => boolean,
  absent: ReadonlySet<string>,
  lineDropped: (id: string) => boolean,
): boolean {
  switch (coupling.type) {
    case "sum":
      return tieDropped(coupling, coordDropped) ||
        coupling.terms.some((term) => coordDropped(term.coordinate) || (term.times !== undefined && coordDropped(term.times))) ||
        (coupling.holds !== undefined && coordDropped(coupling.holds));
    case "table":
    case "rod":
      return tieDropped(coupling, coordDropped) || coordDropped(coupling.leader) || coordDropped(coupling.follower);
    case "swing":
      return tieDropped(coupling, coordDropped) || linkDropped(coupling.ball) || coordDropped(coupling.follower);
    case "loop":
      return frameRefDropped(coupling.a) || frameRefDropped(coupling.b);
    case "latch":
      return coordDropped(coupling.locked) || coordDropped(coupling.by);
    case "formula":
    case "stroke":
      return coordDropped(coupling.leader) || coordDropped(coupling.follower);
    case "line":
      return coordDropped(coupling.leader) || coordDropped(coupling.follower) || lineDropped(coupling.line);
    case "linkage":
    case "pickup":
      return coordDropped(coupling.leader) || coordDropped(coupling.follower) ||
        anchorDropped(coupling.point, absent, frameRefDropped, childContactDropped) ||
        anchorDropped(coupling.against, absent, frameRefDropped, childContactDropped);
    case "passing":
      return coordDropped(coupling.leader) || coordDropped(coupling.follower) ||
        anchorDropped(coupling.point, absent, frameRefDropped, childContactDropped) ||
        anchorDropped(coupling.plane, absent, frameRefDropped, childContactDropped);
  }
}

function keep<Value>(
  rows: Readonly<Record<string, Value>>,
  holds: (value: Value) => boolean,
): Readonly<Record<string, Value>> {
  return Object.fromEntries(Object.entries(rows).filter(([, value]) => holds(value)));
}
