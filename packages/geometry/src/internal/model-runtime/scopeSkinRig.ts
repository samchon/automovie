import type {
  IAutoMovieRig,
  IAutoMovieRigCoordinate,
  IAutoMovieRigLoose,
  IAutoMovieRigRelation,
  IAutoMovieRigSymmetry,
  IAutoMovieSkinFloor,
  IAutoMovieSkinReading,
  IAutoMovieSkinRig,
  IAutoMovieSkinTwist,
} from "@automovie/interface";

import { renameCoupling } from "./renameCoupling";

/**
 * Scope every link, joint, channel, share, reading and auxiliary identifier of a nested
 * drawing rig so repeated or sibling rigged assemblies never collide.
 */
export function scopeSkinRig(
  source: IAutoMovieSkinRig,
  allocate: (name: string) => string,
  partId: (name: string) => string,
): {
  readonly rig: IAutoMovieSkinRig;
  readonly rootLink: string;
  readonly linkMap: ReadonlyMap<string, string>;
  readonly coordMap: ReadonlyMap<string, string>;
} {
  const rig: IAutoMovieRig = source.rig;
  const linkMap: Map<string, string> = new Map();
  const coordMap: Map<string, string> = new Map();
  const memberMap: Map<string, string> = new Map();
  const endMap: Map<string, string> = new Map();
  const rowMap: Map<string, string> = new Map();

  for (const link of rig.links) {
    if (!linkMap.has(link.id)) {
      const scoped: string = allocate(link.id);
      linkMap.set(link.id, scoped);
      memberMap.set(link.id, scoped);
    }
  }
  for (const item of [...(rig.sites ?? []), ...(rig.loose ?? [])]) {
    if (!memberMap.has(item.id)) memberMap.set(item.id, allocate(item.id));
  }
  for (const item of [
    ...(rig.joints ?? []),
    ...(rig.channels ?? []),
    ...(rig.shares ?? []),
    ...(source.readings ?? []),
  ]) {
    if (!coordMap.has(item.id)) coordMap.set(item.id, allocate(item.id));
  }
  for (const end of rig.ends ?? []) {
    if (!endMap.has(end.id)) endMap.set(end.id, allocate(end.id));
  }
  for (const row of [
    ...(rig.couplings ?? []),
    ...(rig.symmetries ?? []),
    ...(rig.habits ?? []),
    ...(rig.relations ?? []),
  ]) {
    if (!rowMap.has(row.id)) rowMap.set(row.id, allocate(row.id));
  }

  const children: ReadonlySet<string> = new Set(
    (rig.joints ?? []).map((joint) => joint.child),
  );
  const rootOriginal: string =
    rig.links.find((link) => !children.has(link.id))?.id ??
    rig.links[0]?.id ??
    "root";
  const rootLink: string = linkMap.get(rootOriginal) ?? allocate(rootOriginal);

  const linkName = (id: string): string => linkMap.get(id) ?? id;
  const memberName = (id: string): string =>
    memberMap.get(id) ?? linkMap.get(id) ?? coordMap.get(id) ?? id;
  const coordName = (id: string): string => coordMap.get(id) ?? id;
  const endName = (id: string): string => endMap.get(id) ?? id;
  const rowName = (id: string): string => rowMap.get(id) ?? allocate(id);
  const coord = (c: IAutoMovieRigCoordinate): IAutoMovieRigCoordinate => ({
    ...c,
    of: coordName(c.of),
  });

  const scopedRig: IAutoMovieRig = {
    ...rig,
    links: rig.links.map((link) => ({ ...link, id: linkName(link.id) })),
    ...(rig.joints && {
      joints: rig.joints.map((joint) => ({
        ...joint,
        id: coordName(joint.id),
        parent: linkName(joint.parent),
        child: linkName(joint.child),
      })),
    }),
    ...(rig.channels && {
      channels: rig.channels.map((channel) => ({
        ...channel,
        id: coordName(channel.id),
      })),
    }),
    ...(rig.controls && {
      controls: Object.fromEntries(
        Object.entries(rig.controls).map(([key, control]) => [
          allocate(key),
          { ...control, target: coordName(control.target) },
        ]),
      ),
    }),
    ...(rig.couplings && {
      couplings: rig.couplings.map((row) =>
        renameCoupling(row, memberName, rowName(row.id), coordName),
      ),
    }),
    ...(rig.shares && {
      shares: rig.shares.map((share) => ({
        id: coordName(share.id),
        parts: share.parts.map((part) => ({
          ...part,
          coordinate: coord(part.coordinate),
        })),
      })),
    }),
    ...(rig.sites && {
      sites: rig.sites.map((site) => ({
        ...site,
        id: memberName(site.id),
        on: { ...site.on, id: memberName(site.on.id) },
        ...(site.surface.type === "solid" && {
          surface: { ...site.surface, solid: memberName(site.surface.solid) },
        }),
      })),
    }),
    ...(rig.restPairs && {
      restPairs: rig.restPairs.map(({ from, to }) => ({ from: memberName(from), to: memberName(to) })),
    }),
    ...(rig.ends && {
      ends: rig.ends.map((end) => ({
        ...end,
        id: endName(end.id),
        from: linkName(end.from),
        site: memberName(end.site),
        ...(end.bend && { bend: { ...end.bend, joint: coordName(end.bend.joint) } }),
      })),
    }),
    ...(rig.carriers && {
      carriers: rig.carriers.map((carrier) => ({
        ...carrier,
        link: linkName(carrier.link),
        ends: carrier.ends.map(endName),
      })),
    }),
    ...(rig.symmetries && {
      symmetries: rig.symmetries.map(renameSymmetry),
    }),
    ...(rig.loose && {
      loose: rig.loose.map(renameLoose),
    }),
    ...(rig.relations && {
      relations: rig.relations.map(renameRelation),
    }),
    ...(rig.landmarks && {
      landmarks: rig.landmarks.map((set) => ({
        ...set,
        points: set.points.map((point) => ({
          ...point,
          source: point.source.map((src) =>
            src.type === "surface"
              ? src
              : { ...src, joint: memberName(src.joint) },
          ),
        })),
      })),
    }),
    ...(rig.sounds && {
      sounds: rig.sounds.map((sound) => ({
        ...sound,
        values: sound.values.map((value) => ({ ...value, ...coord(value) })),
      })),
    }),
    ...(rig.habits && {
      habits: rig.habits.map((habit) => ({ ...habit, id: rowName(habit.id) })),
    }),
  };

  const scoped: IAutoMovieSkinRig = {
    rig: scopedRig,
    root: source.root,
    ...(source.twists && {
      twists: source.twists.map(
        (twist: IAutoMovieSkinTwist): IAutoMovieSkinTwist => ({
          ...twist,
          follower: coord(twist.follower),
          segment: linkName(twist.segment),
          parent: twist.parent === null ? null : linkName(twist.parent),
          end: twist.end === null ? null : linkName(twist.end),
        }),
      ),
    }),
    ...(source.floors && {
      floors: source.floors.map(
        (floor: IAutoMovieSkinFloor): IAutoMovieSkinFloor => ({
          ...floor,
          ...(floor.ceiling && {
            ceiling: { ...floor.ceiling, link: linkName(floor.ceiling.link) },
          }),
          chain: floor.chain.map((step) => ({
            ...step,
            coordinate: coord(step.coordinate),
          })),
          points: floor.points.map((point) => ({
            ...point,
            links: point.links.map(linkName),
          })),
        }),
      ),
    }),
    ...(source.readings && {
      readings: source.readings.map(
        (reading: IAutoMovieSkinReading): IAutoMovieSkinReading => ({
          ...reading,
          id: coordName(reading.id),
          joint: coordName(reading.joint),
        }),
      ),
    }),
  };

  return { rig: scoped, rootLink, linkMap, coordMap };

  function renameSymmetry(row: IAutoMovieRigSymmetry): IAutoMovieRigSymmetry {
    const renameRef = (of: IAutoMovieRigSymmetry.IPart["of"]): ((id: string) => string) =>
      of === "end" ? endName : memberName;
    return {
      ...row,
      id: rowName(row.id),
      parts: row.parts.map((part) => ({
        ...part,
        from: renameRef(part.of)(part.from),
        to: renameRef(part.of)(part.to),
      })),
      values: row.values.map((value) => ({
        ...value,
        coordinate: coord(value.coordinate),
      })),
      ...(row.preferred && {
        preferred: row.preferred.flatMap((id) => {
          const pairs: readonly IAutoMovieRigSymmetry.IPart[] = row.parts.filter(
            ({ from, to }) => from === id || to === id,
          );
          return pairs.length === 0
            ? [memberName(id)]
            : [...new Set(pairs.map((part) => renameRef(part.of)(id)))];
        }),
      }),
    };
  }

  function renameRelation(row: IAutoMovieRigRelation): IAutoMovieRigRelation {
    const id: string = rowName(row.id);
    switch (row.type) {
      case "apart":
        return {
          ...row,
          id,
          a: row.a.map(memberName),
          b: row.b.map(memberName),
        };
      case "inside":
        return {
          ...row,
          id,
          group: row.group.map(memberName),
          volume: row.volume.map(memberName),
        };
      case "covered":
        return { ...row, id, of: memberName(row.of), on: memberName(row.on) };
    }
  }

  function renameLoose(row: IAutoMovieRigLoose): IAutoMovieRigLoose {
    if (row.type === "joints")
      return {
        ...row,
        id: memberName(row.id),
        joints: row.joints.map(coordName),
      };
    const common = {
      id: memberName(row.id),
      ...(row.parts && { parts: row.parts.map(partId) }),
      ...(row.carries && {
        carries: row.carries.map((entry) => ({
          ...entry,
          part: partId(entry.part),
        })),
      }),
      fixed: row.fixed.map((fixed) => ({
        ...fixed,
        link: linkName(fixed.link),
      })),
    };
    if (row.type === "cord")
      return {
        ...row,
        ...common,
        ...(row.guides && {
          guides: row.guides.map((guide) => ({
            ...guide,
            link: linkName(guide.link),
          })),
        }),
      };
    if (row.type === "sheet")
      return {
        ...row,
        ...common,
        ...(row.over && { over: row.over.map(memberName) }),
      };
    return { ...row, ...common };
  }
}
