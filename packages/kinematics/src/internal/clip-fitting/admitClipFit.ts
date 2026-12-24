import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { admitClipContact } from "./admitClipContact";
import { admitClipTracks } from "./admitClipTracks";
import { clipFinding } from "./clipFinding";
import { findRigCoordinates } from "./findRigCoordinates";
import { findRigEnd } from "./findRigEnd";
import { listClipChain } from "./listClipChain";

type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/** Greatest error of the length of a quaternion that a file may state, as external motion is admitted. */
const UNIT_TOLERANCE: number = 1e-4;

/** Everything that stands against a fit before anything is computed. */
export function admitClipFit(props: AutoMovieKinematicsClipFitting.IProps): readonly Finding[] {
  const { clip, links, rig, map, tolerance } = props;
  const findings: Finding[] = [];
  const add = (kind: Finding["kind"], segments: Finding["segments"], value: Finding["value"], expected: string, reason: string, fix: string): void => {
    findings.push(clipFinding("error", { kind, segments, value, expected, reason, fix }));
  };
  const above = (segments: Finding["segments"], value: number): void => {
    if (value <= 0) add("range", segments, value, "A number above 0", `${segments.join(".")} is ${value}.`, "State a number above 0.");
  };
  const unit = (segments: Finding["segments"], { x, y, z, w }: IAutoMovieQuaternion): void => {
    const length: number = Math.hypot(x, y, z, w);
    if (Math.abs(length - 1) > UNIT_TOLERANCE)
      add("range", segments, length, `A quaternion of length 1 within ${UNIT_TOLERANCE}`, `Its length is ${length}.`, "Bring it to unit length.");
  };

  const numbers: ReadonlyMap<string, number> = new Map(links.map(({ id }, index) => [id, index]));
  if (!links.length) add("missing", ["links"], 0, "The links of the recorded body", "The recording has no link.", "State its links, a parent before its children.");
  links.forEach(({ id, parent, rest, compare }, index) => {
    if (numbers.get(id) !== index) add("duplicate", ["links", index, "id"], id, "A name of its own", `Two links are named ${id}.`, "Rename one of them.");
    const at: number | undefined = parent === null ? -1 : numbers.get(parent);
    if (at === undefined) add("reference", ["links", index, "parent"], parent, "The id of a link", `${id} is carried by ${parent}, which is no link of the recording.`, "Name the link that carries it.");
    else if (at >= index) add("cycle", ["links", index, "parent"], parent, "A parent that stands before its child", `${parent} stands behind ${id}, so the links are out of order or carry each other.`, "List every link behind the one that carries it.");
    else if (at < 0 && index > 0) add("range", ["links", index, "parent"], null, "One link without a parent, the first one", `${id} is a second root.`, "Name the link that carries it, or fit each tree by itself.");
    unit(["links", index, "rest", "rotation"], rest.rotation);
    if (compare) unit(["links", index, "compare"], compare);
    for (const axis of ["x", "y", "z"] as const) above(["links", index, "rest", "scale", axis], rest.scale[axis]);
  });
  if (clip.duration < 0) add("range", ["clip", "duration"], clip.duration, "A duration of at least 0", "The recording ends before it begins.", "State its true duration.");
  findings.push(...admitClipTracks(clip, UNIT_TOLERANCE));

  above(["tolerance", "distance"], tolerance.distance);
  above(["tolerance", "angle"], tolerance.angle);
  above(["tolerance", "time"], tolerance.time);
  if (map.scale !== null) above(["map", "scale"], map.scale);
  if (map.pace !== null) above(["map", "pace"], map.pace);
  unit(["map", "place", "turn"], map.place.turn);
  unit(["map", "place", "root", "rotation"], map.place.root.rotation);
  map.place.values?.forEach(({ of, axis, value }, index) => {
    const found: ReturnType<typeof findRigCoordinates> = findRigCoordinates(rig, { of, axis });
    const segments: Finding["segments"] = ["map", "place", "values", index];
    if (!found) add("reference", segments, axis === undefined ? of : `${of}.${axis}`, "One coordinate or a share of the rig", "The rig has no such coordinate, or the joint has several and no axis is named.", "Name a joint with its axis, a share or a channel.");
    else if (!found.shares) add("unsupported", segments, of, "A share whose parts are stated", `The parts of ${of} follow from comfort, which a fit does not read.`, "State the value of each joint.");
    if (typeof value !== "number") add("unsupported", [...segments, "value"], null, "A plain number", "The compared pose is read before any other number.", "State the value itself.");
  });

  const known = (segments: Finding["segments"], id: string): boolean => {
    if (numbers.has(id)) return true;
    add("reference", segments, id, "The id of a link of the recording", `The recording has no link ${id}.`, "Name one of its links.");
    return false;
  };
  const targets: ReadonlyMap<string, number> = new Map(rig.links.map(({ id }, index) => [id, index]));
  const target = (segments: Finding["segments"], id: string): boolean => {
    if (targets.has(id)) return true;
    add("reference", segments, id, "The id of a link of the rig", `The rig has no link ${id}.`, "Name one of its links.");
    return false;
  };
  const source = (link: number): number => {
    const { parent } = links[link]!;
    return parent === null ? -1 : numbers.get(parent)!;
  };
  const taken: Set<number> = new Set();
  const take = (segments: Finding["segments"], link: number, from: string): void => {
    if (taken.has(link)) add("duplicate", segments, rig.links[link]!.id, "One entry for each link of the rig", `Two entries move ${rig.links[link]!.id}.`, "Take it out of one of them.");
    taken.add(link);
    if (link === 0 && from !== (map.carrier ?? links[0]?.id))
      add("conflict", segments, from, `The carrier of the map, ${map.carrier ?? links[0]?.id}`, `The root link follows the carrier in place and would follow ${from} in attitude.`, "Name one link for both.");
  };
  if (map.carrier !== undefined) known(["map", "carrier"], map.carrier);
  map.pairs.forEach(({ from, to }, index) => {
    known(["map", "pairs", index, "from"], from);
    if (target(["map", "pairs", index, "to"], to)) take(["map", "pairs", index, "to"], targets.get(to)!, from);
  });
  map.chains.forEach(({ from, to }, index) => {
    const segments: Finding["segments"] = ["map", "chains", index];
    const sourced: boolean = from.map((id, end) => known([...segments, "from", end], id)).every((one) => one);
    const targeted: boolean = to.map((id, end) => target([...segments, "to", end], id)).every((one) => one);
    // A ring among the links has been found above and would never end here.
    if (sourced && !findings.some(({ kind }) => kind === "cycle" || kind === "duplicate") && !listClipChain(source, numbers.get(from[0])!, numbers.get(from[1])!))
      add("reference", [...segments, "from"], from[0], "A first link that carries the last one", `${from[0]} does not carry ${from[1]}.`, "Name the chain from its carrier outward.");
    if (!targeted) return;
    const chain: readonly number[] | null = listClipChain((link) => rig.links[link]!.parent, targets.get(to[0])!, targets.get(to[1])!);
    if (chain) for (const link of chain) take([...segments, "to"], link, from[0]);
    else add("reference", [...segments, "to"], to[0], "A first link that carries the last one", `${to[0]} does not carry ${to[1]}.`, "Name the chain from its carrier outward.");
  });
  map.slides.forEach(({ from, to, scale }, index) => {
    known(["map", "slides", index, "from"], from);
    above(["map", "slides", index, "scale"], scale);
    if (!rig.coordinates.some((one) => one.of === to && one.motion === "slide"))
      add("reference", ["map", "slides", index, "to"], to, "A joint of the rig with a sliding axis", `The rig has no joint ${to} that slides.`, "Name such a joint.");
    if (map.slides.findIndex((one) => one.to === to) < index)
      add("duplicate", ["map", "slides", index, "to"], to, "One entry for each joint", `Two entries slide ${to}.`, "Take one of them out.");
  });
  map.channels.forEach(({ node, path, component, to, error }, index) => {
    const segments: Finding["segments"] = ["map", "channels", index];
    const track = clip.tracks.find(({ channel }) => channel.kind === "node" && channel.node === node && channel.path === path);
    const width: number = track ? track.values.length / track.times.length / (track.interpolation === "cubicspline" ? 3 : 1) : 0;
    if (!track) add("reference", segments, `${node}.${path}`, "A track of the recording", `The recording has no track ${path} of ${node}.`, "Name one of its tracks.");
    else if (component < 0 || component >= width || component % 1 !== 0)
      add("range", [...segments, "component"], component, `A whole number from 0 to ${width - 1}`, `A key of this track has ${width} numbers.`, "Name one of them.");
    if (!rig.coordinates.some((one) => one.of === to && one.motion === "channel"))
      add("reference", [...segments, "to"], to, "A channel of the rig", `The rig has no channel ${to}.`, "Name one of its channels.");
    if (map.channels.findIndex((one) => one.to === to) < index)
      add("duplicate", [...segments, "to"], to, "One entry for each channel", `Two entries set ${to}.`, "Take one of them out.");
    above([...segments, "error"], error);
  });

  const carries = (segments: Finding["segments"], carrier: string, link: string | null): void => {
    if (link === null) {
      add("reference", segments, null, "A link of the recording", "What touches or arrives is fixed to the world of the recording.", "Name the link that carries it.");
      return;
    }
    if (known(segments, link) && numbers.has(carrier) && !findings.some(({ kind }) => kind === "cycle" || kind === "duplicate") && !listClipChain(source, numbers.get(carrier)!, numbers.get(link)!))
      add("reference", segments, link, `A link that ${carrier} carries`, `${carrier} does not carry ${link}.`, "Name the carrier at which this chain begins.");
  };
  const ends = (segments: Finding["segments"], id: string): void => {
    const end: number = findRigEnd(rig, id);
    if (end < 0) add("reference", segments, id, "An end of the rig", `The rig has no end ${id}.`, "Name one of its ends.");
    else if (rig.sites[rig.ends[end]!.site]!.link < 0)
      add("unsupported", segments, id, "An end whose site is fixed to a link", `The site of ${id} follows loose matter, whose place no angle gives.`, "Name an end on a link.");
  };
  map.ends.forEach(({ end, carrier, tip }, index) => {
    ends(["map", "ends", index, "end"], end);
    if (known(["map", "ends", index, "carrier"], carrier)) carries(["map", "ends", index, "tip", "link"], carrier, tip.link);
  });
  map.contacts.forEach((contact, index) => {
    const segments: Finding["segments"] = ["map", "contacts", index];
    ends([...segments, "chain"], contact.chain);
    if (known([...segments, "carrier"], contact.carrier)) carries([...segments, "point", "link"], contact.carrier, contact.point.link);
    if (contact.support.link !== null) known([...segments, "support", "link"], contact.support.link);
    findings.push(...admitClipContact(contact, segments, clip.duration, tolerance.time));
  });
  if (map.scale === null && !map.contacts.length)
    add("missing", ["map", "scale"], null, "A factor, or a touch from which it follows", "No touch tells which chain carries the body.", "State the scale.");
  return findings;
}
