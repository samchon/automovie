import { IAutoMovieModel } from "@automovie/interface";
import type { IAutoMovieViolationCollector } from "@automovie/interface";
import { AutoMovieEngineSha256DigestPattern } from "../../validation/AutoMovieEngineSha256DigestPattern";
import type { IImportedAsset } from "./IImportedAsset";
import type { IImportedClosure } from "./IImportedClosure";
import type { IImportedLod } from "./IImportedLod";

/*
 * The escape hatch to an external asset, opened exactly as far as the record
 * can be checked.
 *
 * A prop that names a registration is drawing somebody else's bytes, and the
 * one thing that must not travel with them is meaning: the appearance is
 * imported, while the volume the engine measures, the body it weighs, the
 * affordances it rests things on and the articulation it drives all stay
 * authored on this spec. So this gate never asks whether the mesh is a chair.
 * It asks whether the reference is a reference at all, whether the media is the
 * kind a prop can be, and whether the sealed closure is internally coherent,
 * which is every question about imported bytes that can be settled without the
 * bytes.
 *
 * The media test is `gltf-static-v1`, the same profile general instancing
 * accepts, because the other two profiles are rigged humans: a skinned or VRM
 * appearance is a performer, and a performer is `forgeCast`'s subject, not a
 * thing that can be stacked on a table. `forgeProp` already refuses a prop
 * carrying a skeleton for that reason; an imported humanoid whose skeleton
 * lives in the file rather than the record would otherwise walk straight past
 * it.
 *
 * Whether the reference resolves and whether each digest matches bytes on disk
 * remain the builder's responsibility. The engine holds neither the
 * production's model registry nor its files, while the builder holds both.
 */
export function gateImportedAppearance(
  model: IAutoMovieModel,
  modelRef: string,
  out: IAutoMovieViolationCollector,
): void {
  const path: string = "$input.model";
  if (model.origin !== "imported")
    out.push(
      "type",
      `${path}.origin`,
      `a prop citing modelRef "${modelRef}" draws imported bytes, so its origin must be "imported", but was "${model.origin}"`,
      model.origin,
    );
  if (model.asset === null)
    out.push(
      "type",
      `${path}.asset`,
      "an imported prop must name the binary payload its appearance is drawn from",
      model.asset,
    );

  const imported: IImportedClosure | undefined = model.imported;
  if (imported === undefined) {
    out.push(
      "type",
      `${path}.imported`,
      `modelRef "${modelRef}" carries no builder-sealed ingest closure, so the appearance references no bytes at all`,
      imported,
    );
    return;
  }

  imported.assets.forEach((entry: IImportedAsset, index: number): void => {
    const ap: string = `${path}.imported.assets[${index}]`;
    const known: boolean =
      imported.assets.findIndex(
        (other: IImportedAsset): boolean => other.path === entry.path,
      ) < index;
    if (entry.path.trim().length === 0)
      out.push(
        "type",
        `${ap}.path`,
        "a sealed asset path must be a non-empty project-relative path",
        entry.path,
      );
    else if (known)
      out.push(
        "type",
        `${ap}.path`,
        `sealed asset path "${entry.path}" is declared twice; one path carries one digest`,
        entry.path,
      );
    if (!AutoMovieEngineSha256DigestPattern.test(entry.digest))
      out.push(
        "type",
        `${ap}.digest`,
        `a sealed digest must be "sha256:" followed by 64 lowercase hexadecimal digits, but was "${entry.digest}"`,
        entry.digest,
      );
  });

  if (imported.profile !== "gltf-static-v1")
    out.push(
      "type",
      `${path}.imported.profile`,
      `a prop's imported appearance must be rigid "gltf-static-v1" geometry, but was "${imported.profile}": a humanoid appearance is a performer and goes through forgeCast`,
      imported.profile,
    );
  if (imported.humanoidBones.length > 0)
    out.push(
      "type",
      `${path}.imported.humanoidBones`,
      `a rigid prop's appearance maps no humanoid bones, but ${imported.humanoidBones.length} were sealed`,
      imported.humanoidBones.length,
    );

  const levels: string[] = [];
  imported.lod.forEach((entry: IImportedLod, index: number): void => {
    const lp: string = `${path}.imported.lod[${index}]`;
    if (levels.includes(entry.level))
      out.push(
        "type",
        `${lp}.level`,
        `LOD level "${entry.level}" is declared twice; one level is one set of bytes`,
        entry.level,
      );
    levels.push(entry.level);
    if (entry.profile !== imported.profile)
      out.push(
        "type",
        `${lp}.profile`,
        `LOD "${entry.level}" was ingested as "${entry.profile}" while the appearance is "${imported.profile}"; every level of one appearance shares its profile`,
        entry.profile,
      );
    if (entry.humanoidBones.length > 0)
      out.push(
        "type",
        `${lp}.humanoidBones`,
        `a rigid prop's LOD "${entry.level}" maps no humanoid bones, but ${entry.humanoidBones.length} were sealed`,
        entry.humanoidBones.length,
      );
    const wellFormed: boolean = AutoMovieEngineSha256DigestPattern.test(entry.digest);
    if (!wellFormed)
      out.push(
        "type",
        `${lp}.digest`,
        `a sealed digest must be "sha256:" followed by 64 lowercase hexadecimal digits, but was "${entry.digest}"`,
        entry.digest,
      );
    // The first entry wins, so a path sealed twice is reported once above
    // rather than turning every later reader of it into a second complaint.
    const sealed: string | undefined = imported.assets.find(
      (asset: IImportedAsset): boolean => asset.path === entry.asset,
    )?.digest;
    if (sealed === undefined)
      out.push(
        "type",
        `${lp}.asset`,
        `LOD "${entry.level}" binds "${entry.asset}", which the sealed byte ledger does not cover`,
        entry.asset,
      );
    // A malformed digest is already reported, and comparing it against the
    // ledger would answer for that same fault a second time under another name.
    else if (wellFormed && sealed !== entry.digest)
      out.push(
        "type",
        `${lp}.digest`,
        `LOD "${entry.level}" reads "${entry.asset}" at ${entry.digest} while the sealed ledger carries ${sealed} for that path; one path is one set of bytes`,
        entry.digest,
      );
  });

  const hero: IImportedLod | undefined = imported.lod.find(
    (entry: IImportedLod): boolean => entry.level === "hero",
  );
  if (hero === undefined)
    out.push(
      "type",
      `${path}.imported.lod`,
      "an imported appearance needs a hero LOD: the level the prop's own asset binds",
      imported.lod.map((entry: IImportedLod): string => entry.level),
    );
  else if (model.asset !== null && hero.asset !== model.asset)
    out.push(
      "type",
      `${path}.imported.lod`,
      `the hero LOD binds "${hero.asset}" while the prop draws "${model.asset}"; one appearance is one set of bytes`,
      hero.asset,
    );
}
