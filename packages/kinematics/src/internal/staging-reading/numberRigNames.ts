import type { IAutoMovieRig } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigNames } from "./IRigNames";
import type { IRigPart } from "./IRigPart";
import type { IRigSolidPlace } from "./IRigSolidPlace";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/**
 * Give every named part of a rig its number.
 *
 * Of two parts with one id in one namespace the first one keeps it. A second joint or axis is
 * read under another id, because something hangs on it, and any other second part is left out.
 * All references are read afterwards, so none depends on the order of the lists.
 */
export function numberRigNames(
  rig: IAutoMovieRig,
  report: IReadingReport,
): IRigNames {
  const frames: Map<string, IRigPart<"link" | "site" | "loose">> = new Map();
  const coordinates: Map<string, IRigPart<"joint" | "share" | "channel">> = new Map();
  const ends: Map<string, number> = new Map();
  const materials: Map<string, number> = new Map();
  const solids: Map<string, IRigSolidPlace> = new Map();
  const places: Map<object, Map<string, ReadingPath>> = new Map();

  rig.links.forEach(({ id, solids: own }, link: number): void => {
    add(frames, id, { kind: "link", index: link }, ["links", link]);
    own.forEach((solid, index: number): void =>
      add(solids, solid.id, { link, index }, ["links", link, "solids", index]),
    );
  });
  rig.joints?.forEach(({ id, motion }, index: number): void => {
    add(coordinates, id, { kind: "joint", index }, ["joints", index]);
    if (motion.type === "axes")
      addAll(motion.axes, ["joints", index, "motion", "axes"]);
  });
  rig.channels?.forEach(({ id }, index: number): void =>
    add(coordinates, id, { kind: "channel", index }, ["channels", index]),
  );
  addAll(rig.couplings, ["couplings"]);
  rig.shares?.forEach(({ id }, index: number): void =>
    add(coordinates, id, { kind: "share", index }, ["shares", index]),
  );
  rig.sites?.forEach(({ id }, index: number): void =>
    add(frames, id, { kind: "site", index }, ["sites", index]),
  );
  rig.ends?.forEach(({ id }, index: number): void =>
    add(ends, id, index, ["ends", index]),
  );
  addAll(rig.symmetries, ["symmetries"]);
  rig.loose?.forEach(({ id }, index: number): void =>
    add(frames, id, { kind: "loose", index }, ["loose", index]),
  );
  rig.materials?.forEach(({ id }, index: number): void =>
    add(materials, id, index, ["materials", index]),
  );
  addAll(rig.relations, ["relations"]);
  addAll(rig.landmarks, ["landmarks"]);
  rig.landmarks?.forEach(({ points }, index: number): void =>
    addAll(points, ["landmarks", index, "points"]),
  );
  addAll(rig.sounds, ["sounds"]);
  addAll(rig.habits, ["habits"]);
  return { frames, coordinates, ends, materials, solids };

  function addAll(
    parts: readonly { readonly id: string }[] | undefined,
    segments: ReadingPath,
  ): void {
    const own: Map<string, number> = new Map();
    parts?.forEach(({ id }, index: number): void =>
      add(own, id, index, [...segments, index]),
    );
  }

  function add<Part>(
    names: Map<string, Part>,
    id: string,
    part: Part,
    segments: ReadingPath,
  ): void {
    const known: Map<string, ReadingPath> = places.get(names) ?? new Map();
    places.set(names, known);
    const first: ReadingPath | undefined = known.get(id);
    if (first === undefined) {
      known.set(id, segments);
      names.set(id, part);
      return;
    }
    let next: number = 2;
    while (known.has(`${id}-${next}`)) ++next;
    addFinding(report, {
      kind: "duplicate",
      segments: [...segments, "id"],
      value: id,
      expected: "An id that no other part of this namespace has",
      reason: `"${id}" already names the part at ${first.join(".")}.`,
      fix: "Give one of both another id.",
      ...(segments[0] === "joints" ? { remedy: { at: [...segments, "id"], to: `${id}-${next}` } } : {}),
    });
  }
}
