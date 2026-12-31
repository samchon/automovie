import type {
  IAutoMovieClip,
  IAutoMovieClipMap,
  IAutoMovieResolvedRig,
  IAutoMovieTolerance,
} from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { ClipFindingReport } from "./ClipFindingReport";
import type { IClipOrigins } from "./IClipOrigins";
import type { clipFinding } from "./clipFinding";
import { findRigEnd } from "./findRigEnd";
import type { indexClipTracks } from "./indexClipTracks";
import { listClipChain } from "./listClipChain";
import type { nameRigCoordinate } from "./nameRigCoordinate";
import { settleClipContact } from "./settleClipContact";
import { settleClipTurn } from "./settleClipTurn";
import { settleRigValues } from "./settleRigValues";

/**
 * Take out of a map every entry that names nothing or moves again what another one moves.
 *
 * Of two entries for one thing the first one counts. What no entry names any more is
 * reported by the fit as left out, like all that never had one.
 *
 * @param links The links of the recording, a parent before its children.
 * @param body The body that has the rig.
 * @returns The map, whose names all exist, with the numbers that its entries had.
 */
export function settleClipMap(
  map: IAutoMovieClipMap,
  links: readonly AutoMovieKinematicsClipFitting.ILink[],
  clip: IAutoMovieClip,
  rig: IAutoMovieResolvedRig,
  body: string,
  tolerance: IAutoMovieTolerance,
  tell: ClipFindingReport,
  coordinateName: ReturnType<typeof nameRigCoordinate>,
  lookup: ReturnType<typeof indexClipTracks>,
): { readonly map: IAutoMovieClipMap; readonly origins: IClipOrigins } {
  const add = (
    kind: Told["kind"],
    segments: Segments,
    value: Told["value"],
    expected: string,
    reason: string,
    fix: string,
  ): false => {
    tell({ kind, segments, value, expected, reason, fix });
    return false;
  };
  const numbers: ReadonlyMap<string, number> = new Map(
    links.map(({ id }, index) => [id, index]),
  );
  const targets: ReadonlyMap<string, number> = new Map(
    map.pairs.length || map.chains.length ? rig.links.map(({ id }, index) => [id, index] as const) : [],
  );
  const known = (segments: Segments, id: string): boolean =>
    numbers.has(id) ||
      add("reference", segments, id, "The id of a link of the recording", `The recording has no link ${id}. The entry is left out.`, "Name one of its links.");
  const target = (segments: Segments, id: string): boolean =>
    targets.has(id) ||
      add("reference", segments, id, "The id of a link of the rig", `The rig has no link ${id}. The entry is left out.`, "Name one of its links.");
  const above = (segments: Segments, value: number, instead: string): boolean =>
    value > 0 ||
      add("range", segments, value, "A number above 0", `${segments.join(".")} is ${value}. ${instead}`, "State a number above 0.");
  const source = (link: number): number => {
    const { parent } = links[link]!;
    return parent === null ? -1 : numbers.get(parent)!;
  };

  let carrier: string | undefined = map.carrier !== undefined && !numbers.has(map.carrier)
    ? undefined
    : map.carrier;
  if (carrier !== map.carrier)
    add("reference", ["map", "carrier"], map.carrier!, "The id of a link of the recording", `The recording has no link ${map.carrier}. The root follows ${links[0]!.id}.`, "Name one of its links.");

  const taken: Set<number> = new Set();
  /** Whether an entry may move these links. The root follows one link in place and in attitude. */
  const take = (
    segments: Segments,
    moved: readonly number[],
    from: string,
  ): boolean => {
    const twice: number | undefined = moved.find((link) => taken.has(link));
    if (twice !== undefined)
      return add("duplicate", segments, rig.links[twice]!.id, "One entry for each link of the rig", `Two entries move ${rig.links[twice]!.id}. The first one counts, and this one is left out.`, "Take it out of one of them.");
    if (moved.includes(0) && from !== (carrier ?? links[0]!.id)) {
      const isStated: boolean = carrier !== undefined;
      add(
        "conflict",
        segments,
        from,
        `The carrier of the map, ${carrier ?? links[0]!.id}`,
        `The root link follows the carrier in place and would follow ${from} in attitude. ${isStated ? "The carrier counts, and the entry is left out" : `It follows ${from} in both`}.`,
        "Name one link for both.",
      );
      if (isStated) return false;
      carrier = from;
    }
    for (const link of moved) taken.add(link);
    return true;
  };
  const pairs: readonly number[] = keep(map.pairs, ({ from, to }, index) => {
    const segments: Segments = ["map", "pairs", index];
    // Both names are tested, so that both are told.
    const isKnown: boolean = [known([...segments, "from"], from), target([...segments, "to"], to)].every(Boolean);
    return isKnown && take([...segments, "to"], [targets.get(to)!], from);
  });
  const chains: readonly number[] = keep(map.chains, ({ from, to }, index) => {
    const segments: Segments = ["map", "chains", index];
    const isKnown: boolean = [...from.map((id, end) => known([...segments, "from", end], id)), ...to.map((
      id,
      end,
    ) => target([...segments, "to", end], id))].every(Boolean);
    if (!isKnown) return false;
    if (!listClipChain(source, numbers.get(from[0])!, numbers.get(from[1])!))
      return add("reference", [...segments, "from"], from[0], "A first link that carries the last one", `${from[0]} does not carry ${from[1]}. The entry is left out.`, "Name the chain from its carrier outward.");
    const chain: readonly number[] | null = listClipChain((link) => rig.links[link]!.parent, targets.get(to[0])!, targets.get(to[1])!);
    if (!chain)
      return add("reference", [...segments, "to"], to[0], "A first link that carries the last one", `${to[0]} does not carry ${to[1]}. The entry is left out.`, "Name the chain from its carrier outward.");
    return take([...segments, "to"], chain, from[0]);
  });
  const axes = new Set<string>();
  const scalars = new Set<string>();
  if (map.slides.length || map.channels.length) for (const { of, motion } of rig.coordinates) {
    if (map.slides.length && motion === "slide") axes.add(of);
    if (map.channels.length && motion === "channel") scalars.add(of);
  }
  const sliding: Set<string> = new Set();
  const driven: Set<string> = new Set();
  const slides: readonly number[] = keep(map.slides, (
    { from, to, scale },
    index,
  ) => {
    const segments: Segments = ["map", "slides", index];
    if (
      !known([...segments, "from"], from) || !above([...segments, "scale"], scale, "The entry is left out.")
    )
      return false;
    if (!axes.has(to))
      return add("reference", [...segments, "to"], to, "A joint of the rig with a sliding axis", `The rig has no joint ${to} that slides. The entry is left out.`, "Name such a joint.");
    if (!sliding.has(to)) {
      sliding.add(to);
      return true;
    }
    return add("duplicate", [...segments, "to"], to, "One entry for each joint", `Two entries slide ${to}. The first one counts.`, "Take one of them out.");
  });
  const channels: readonly number[] = keep(map.channels, (
    { node, path, component, to },
    index,
  ) => {
    const segments: Segments = ["map", "channels", index];
    const track = lookup(node, path);
    if (!track)
      return add("reference", segments, `${node}.${path}`, "A track of the recording", `The recording has no track ${path} of ${node}. The entry is left out.`, "Name one of its tracks.");
    const width: number = track.values.length / track.times.length / (track.interpolation === "cubicspline" ? 3 : 1);
    if (component < 0 || component >= width || component % 1 !== 0)
      return add("range", [...segments, "component"], component, `A whole number from 0 to ${width - 1}`, `A key of this track has ${width} numbers. The entry is left out.`, "Name one of them.");
    if (
      !scalars.has(to)
    )
      return add("reference", [...segments, "to"], to, "A channel of the rig", `The rig has no channel ${to}. The entry is left out.`, "Name one of its channels.");
    if (!driven.has(to)) {
      driven.add(to);
      return true;
    }
    return add("duplicate", [...segments, "to"], to, "One entry for each channel", `Two entries set ${to}. The first one counts.`, "Take one of them out.");
  });

  /** Whether the end of a chain is on the rig, and the recorded one goes from its carrier to a link. */
  const endOf = findRigEnd(rig);
  const reaches = (
    segments: Segments,
    name: string,
    end: string,
    base: string,
    tip: "tip" | "point",
    link: string | null,
  ): boolean => {
    const number: number = endOf(end);
    if (number < 0)
      return add("reference", [...segments, name], end, "An end of the rig", `The rig has no end ${end}. The entry is left out.`, "Name one of its ends.");
    if (!known([...segments, "carrier"], base)) return false;
    const path: Segments = [...segments, tip, "link"];
    if (link === null)
      return add("reference", path, null, "A link of the recording", "What touches or arrives is fixed to the world of the recording. The entry is left out.", "Name the link that carries it.");
    if (!known(path, link)) return false;
    return listClipChain(source, numbers.get(base)!, numbers.get(link)!) !== null
      || add("reference", path, link, `A link that ${base} carries`, `${base} does not carry ${link}. The entry is left out.`, "Name the carrier at which this chain begins.");
  };
  const ends: readonly number[] = keep(
    map.ends,
    ({ end, carrier: base, tip }, index) =>
      reaches(["map", "ends", index], "end", end, base, "tip", tip.link),
  );
  const contacts = map.contacts.flatMap((stated, index) => {
    const segments: Segments = ["map", "contacts", index];
    if (
      !reaches(segments, "chain", stated.chain, stated.carrier, "point", stated.point.link)
    )
      return [];
    if (
      stated.support.link !== null && !known([...segments, "support", "link"], stated.support.link)
    )
      return [];
    const contact = settleClipContact(
      stated,
      segments,
      clip.duration,
      tolerance.time,
      tell,
    );
    return contact ? [{ index, contact }] : [];
  });

  const { place } = map;
  const values = place.values && settleRigValues(rig, body, place.values, tell, coordinateName);
  const { carrier: _, ...rest } = map;
  return {
    map: {
      ...rest,
      ...(carrier !== undefined && { carrier }),
      place: {
        ...place,
        turn: settleClipTurn(place.turn, ["map", "place", "turn"], tell),
        root: {
          ...place.root,
          rotation: settleClipTurn(
            place.root.rotation,
            ["map", "place", "root", "rotation"],
            tell,
          ),
        },
        ...(values && { values }),
      },
      pairs: pairs.map((index) => map.pairs[index]!),
      chains: chains.map((index) => map.chains[index]!),
      slides: slides.map((index) => map.slides[index]!),
      channels: channels.map((index) => {
        const channel = map.channels[index]!;
        return above(
          ["map", "channels", index, "error"],
          channel.error,
          `${CHANNEL_ERROR} is taken.`,
        )
          ? channel
          : { ...channel, error: CHANNEL_ERROR };
      }),
      ends: ends.map((index) => map.ends[index]!),
      contacts: contacts.map(({ contact }) => contact),
      scale: map.scale === null || above(["map", "scale"], map.scale, "It is taken from the recording.")
        ? map.scale
        : null,
      pace: map.pace === null || above(["map", "pace"], map.pace, "A fall of this size stays true.")
        ? map.pace
        : null,
    },
    origins: { pairs, chains, contacts: contacts.map(({ index }) => index) },
  };
}
type Told = Parameters<typeof clipFinding>[1];

type Segments = Told["segments"];

/** Largest error of a channel, as a part of its own unit, where the stated one allows nothing. */
const CHANNEL_ERROR: number = 0.001;

/** The numbers of the entries that pass, in their order. */
function keep<Entry>(
  entries: readonly Entry[],
  passes: (entry: Entry, index: number) => boolean,
): readonly number[] {
  return entries.flatMap((entry, index) => (passes(entry, index)
    ? [index]
    : []));
}
