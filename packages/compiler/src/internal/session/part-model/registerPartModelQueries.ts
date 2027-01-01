import {
  AutoMovieGeometryModel,
  AutoMovieGeometryPartLaws,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartInput,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGeometry,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePartUse,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieSite,
} from "@automovie/interface";

import type { IDatabase } from "../../records/IDatabase";
import { equalValues } from "../../records/equalValues";
import type { IBoundPartReference } from "./IBoundPartReference";
import type { IBoundPartSpace } from "./IBoundPartSpace";
import type { IBoundPartTree } from "./IBoundPartTree";
import type { IDroppedExports } from "./IDroppedExports";
import type { IPartFacts } from "./IPartFacts";
import type { IPartLookEntry } from "./IPartLookEntry";
import type { IPartModelKey } from "./IPartModelKey";
import type { IPartModelQueries } from "./IPartModelQueries";
import type { IPartModelSource } from "./IPartModelSource";
import type { IPartOccurrences } from "./IPartOccurrences";
import type { IPartOpeningKey } from "./IPartOpeningKey";
import type { IPartOutline } from "./IPartOutline";
import type { IPartSpaceKey } from "./IPartSpaceKey";
import type { ISlotCheckOutcome } from "./ISlotCheckOutcome";
import { applyPartLookMap } from "./applyPartLookMap";
import { applySpaceSlots } from "./applySpaceSlots";
import { bindPartSpace } from "./bindPartSpace";
import { bindPartTree } from "./bindPartTree";
import { createPartGroupReader } from "./createPartGroupReader";
import { checkPartSlot } from "./checkPartSlot";
import { collectPartCoats } from "./collectPartCoats";
import { extractPartLookMap } from "./extractPartLookMap";
import { indexPartCourses } from "./indexPartCourses";
import { openPartQuery } from "./openPartQuery";
import { openingBlockers } from "./openingBlockers";
import { outlinePartModel } from "./outlinePartModel";
import { partKey } from "./partKey";
import { partReaderDemand } from "./partReaderDemand";
import { projectPartStructure } from "./projectPartStructure";
import { readPartCarrier } from "./readPartCarrier";
import { readPartFacts } from "./readPartFacts";
import { rebaseCompiledPart } from "./rebaseCompiledPart";
import { registerPartMass } from "./registerPartMass";
import { registerPartRig } from "./registerPartRig";
import { resolvePartDraw } from "./resolvePartDraw";
import { toRelativePartFinding } from "./toRelativePartFinding";
import { visitRestingSolids } from "./visitRestingSolids";

/**
 * Register the queries of part models and of the spaces that place them, once for a session.
 *
 * A model that others refer to is compiled once for all occurrences that give it the same values
 * and the same seed. A seed counts only where the model draws from it.
 */
export function registerPartModelQueries(
  registry: IAutoMovieCompilerRegistry & Pick<IDatabase, "seen"> & Partial<Pick<IDatabase, "store">>,
): IPartModelQueries {
  type Finding = IAutoMovieModelReader.Finding;
  type Relative = IAutoMovieCompilerRegistry.IRelative<Finding>;
  function groupMeter(): ((count: number) => void) | undefined {
    const trial = registry.store?.activeTrial;
    if (!trial) return undefined;
    return (count) => {
      // An observing trial records excess without interrupting the expansion.
      if (!trial.debit("occurrences", count)) trial.checkpoint?.("expanding part groups");
    };
  }
  const activeMounts = new Set<string>();

  const drawQuery = openPartQuery<
    Parameters<typeof resolvePartDraw>, ReturnType<typeof resolvePartDraw>, never, never
  >(registry, () => ({
    name: "partModel.draw",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => ({ success: true, value: resolvePartDraw(...input) }),
  }));

  // Equal shapes and equal drawings share one answer, whichever models hold them.
  const formsQuery = openPartQuery<
    Parameters<Build>[0],
    NonNullable<ReturnType<Build>["value"]>,
    Finding,
    ReturnType<Build>["value"]
  >(registry, () => ({
    name: "partModel.forms",
    frozen: true,
    settled: true,
    // Geometry has already read the operands in the assembly's active context.
    // Keep the full relative rule and physical demand, but never key or retain
    // their derived meshes as inputs. A miss still receives the prepared request.
    key: ({ shape, physical }) => ({ shape, physical }),
    execute: (_context, { input }) => AutoMovieGeometryModel.buildForms(input),
  }));
  const drawingQuery = openPartQuery<
    Parameters<Draw>[0],
    IAutoMovieMesh,
    Finding,
    null
  >(registry, () => ({
    name: "partModel.drawing",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => AutoMovieGeometryModel.drawForm(input),
  }));

  interface IBoundPartRecord {
    readonly drawn: IBoundPartTree["drawn"];
    readonly root: IAutoMoviePartUse;
    readonly copies: readonly (readonly [string, IAutoMoviePartUse])[];
    readonly references: readonly (readonly [string, IBoundPartReference])[];
    readonly coursePaths: readonly string[];
    readonly dropped?: IDroppedExports;
  }

  interface AssemblyKey extends IPartModelKey {
    /** Only potential cycles need a path. Ordinary diamonds share their target. */
    readonly ancestors?: readonly string[];
  }

  function childKey(
    target: IPartModelKey,
    reference: IBoundPartReference | undefined,
    owner: string | null,
    scope: IPartModelKey["scope"],
    ancestors: readonly string[] | undefined,
  ): AssemblyKey | null {
    if (owner === null) return target;
    if (target.id === owner && equalValues(target.scope ?? [], scope ?? [])) return null;
    if (!reference?.cyclic) return target;
    const address = JSON.stringify(partKey(target.id, target.scope));
    if (ancestors?.includes(address)) return null;
    return { ...target, ancestors: [...(ancestors ?? []), JSON.stringify(partKey(owner, scope))] };
  }

  // Share bound trees and their choice-omitted exports per `(id, scope, given)` so an N-deep
  // dependency chain or diamond binds each distinct target+inputs once instead of O(N^2).
  const bindQuery = registry.register<
    Omit<IPartModelKey, "reference">,
    IBoundPartRecord,
    Finding,
    IBoundPartRecord | null
  >({
    name: "partModel.bind",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const member = context.member("part-model", input.id, input.scope);
      if (member === undefined) {
        const available: readonly string[] = context
          .index("part-model", input.scope)
          .map((item) => item.id);
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              producer: "partModel.compile",
              kind: "reference",
              severity: "error",
              path: "",
              segments: [],
              sources: [],
              iterations: [],
              value: input.id,
              expected: "A registered part-model declaration",
              reason: `No part-model "${input.id}" is declared in this session.`,
              fix: "Register the part-model via compiler.parts.replace or compiler.add.",
              feasible: { kind: "alternatives", values: available },
            },
          ],
        };
      }
      const rootField = member.field("root");
      if (rootField?.value === undefined || rootField.value === null) {
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              producer: "partModel.compile",
              kind: "missing",
              severity: "error",
              path: "",
              segments: ["root"],
              sources: [],
              iterations: [],
              value: null,
              expected: "A root part use",
              reason: `Part-model "${input.id}" has no root occurrence.`,
              fix: "Provide a root IAutoMoviePartUse on the part-model.",
            },
          ],
        };
      }
      const rootUse = rootField.value as IAutoMoviePartUse;
      if (rootUse.copies !== undefined) return singularUse(["root", "copies"], rootUse.copies.length);
      const { models, told } = openModels(context, input.scope, input.id, EMPTY_OCCURRENCES);
      const bound: IBoundPartTree = bindPartTree(
        input.id,
        rootUse,
        models,
        input.given,
      );
      if (bound.root.part === undefined || bound.root.part === null)
        return joined<IBoundPartRecord>({ success: false, value: null, errors: [] }, [bound, told]);
      const value: IBoundPartRecord = {
        drawn: bound.drawn,
        root: bound.root,
        copies: [...bound.copies],
        references: [...bound.references],
        coursePaths: bound.coursePaths ?? [],
        ...(bound.dropped && { dropped: bound.dropped }),
      };
      if (told.errors.length || told.warnings.length)
        return joined<IBoundPartRecord>({ success: true, value }, [bound, told]);
      const beside = bound.warnings.length > 0 ? { warnings: bound.warnings } : {};
      return bound.errors.length === 0
        ? { success: true, value, ...beside }
        : { success: false, value, errors: bound.errors, ...beside };
    },
  });

  // Project bound trees into structural-only records before assembly (#8822) so
  // editing visual swatches, roughness, opacity, emissive, `paintZones`, or `"coat"`
  // layers backdates `partModel.structure` and skips `partModel.compile` / `partModel.forms`.
  const structureQuery = registry.register<
    Omit<IPartModelKey, "reference">,
    IBoundPartRecord,
    Finding,
    IBoundPartRecord | null
  >({
    name: "partModel.structure",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const boundRes = bindQuery(context, { input });
      if (boundRes.value === null) return boundRes;
      const record: IBoundPartRecord = boundRes.value;
      const value: IBoundPartRecord = {
        drawn: record.drawn,
        root: projectPartStructure(record.root),
        copies: record.copies.map(
          ([path, copyUse]) => [path, projectPartStructure(copyUse)] as const,
        ),
        references: record.references,
        coursePaths: record.coursePaths,
        ...(record.dropped && { dropped: record.dropped }),
      };
      const beside = boundRes.warnings ? { warnings: boundRes.warnings } : {};
      return boundRes.success
        ? { success: true, value, ...beside }
        : { success: false, value, errors: boundRes.errors, ...beside };
    },
  });

  // Structural root projection for `openModels.resolve` so referenced look edits never
  // dirty a parent model's structural assembly (#8822).
  const structureRootQuery = registry.register<
    Pick<IPartModelKey, "id" | "scope">,
    IAutoMoviePartUse | null,
    Finding
  >({
    name: "partModel.structureRoot",
    frozen: true,
    settled: true,
    execute(context, { input: { id, scope } }) {
      const raw = rootOf(context, id, scope);
      return {
        success: true,
        value: raw?.part === undefined || raw.part === null
          ? null
          : projectPartStructure(raw, createPartGroupReader(groupMeter())),
      };
    },
  });

  // Lightweight per-occurrence visual look overlay separated from structural assembly (#8822).
  const lookQuery = registry.register<
    AssemblyKey,
    readonly (readonly [string, IPartLookEntry])[],
    Finding,
    readonly (readonly [string, IPartLookEntry])[] | null
  >({
    name: "partModel.look",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const { ancestors, reference: _reference, ...binding } = input;
      const boundRes = bindQuery(context, { input: binding });
      if (boundRes.value === null) return { success: true, value: [] };
      const record = boundRes.value;
      const copiesMap = new Map<string, IAutoMoviePartUse>(record.copies);
      const refsMap = new Map<string, IBoundPartReference>(record.references);
      const errors: Relative[] = [];
      const coats = collectPartCoats();
      const entries = extractPartLookMap(input.id, record.root, copiesMap, (part, path) => {
        const refInfo = refsMap.get(JSON.stringify(path));
        const scope = refInfo ? refInfo.scope : part.scope ?? input.scope;
        const target = childKey({
          ...partKey(part.id, scope),
          ...(refInfo?.given !== undefined && { given: refInfo.given }),
        }, refInfo, input.id, input.scope, ancestors);
        if (!target) return [];
        const nested = lookQuery(context, { input: { ...target, reference: true } });
        if (!nested.success)
          for (const error of nested.errors) errors.push(throughReference(error, refInfo));
        return nested.value ?? [];
      }, coats.visit);
      coats.apply(entries, () => compileQuery(context, { input }).value, errors);
      const value = [...entries.entries()];
      return errors.length ? { success: false, value, errors } : { success: true, value };
    },
  });

  const compileQuery = registry.register<
    AssemblyKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >({
    name: "partModel.compile",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const boundRes = structureQuery(context, {
        input: {
          id: input.id,
          ...(input.scope !== undefined && { scope: input.scope }),
          ...(input.given !== undefined && { given: input.given }),
        },
      });
      if (boundRes.value === null) {
        return {
          success: false,
          value: null,
          errors: boundRes.success ? [] : boundRes.errors,
          ...(boundRes.warnings ? { warnings: boundRes.warnings } : {}),
        };
      }
      const record: IBoundPartRecord = boundRes.value;
      const copiesMap: ReadonlyMap<string, IAutoMoviePartUse> = new Map(record.copies);
      const refsMap: ReadonlyMap<string, IBoundPartReference> = new Map(record.references);
      const lookup = indexPartCourses(record.coursePaths, "binding");
      const { readers, told } = openModels(context, input.scope, input.id, {
        referenceAt: (path) => lookup(refsMap, path),
        copyAt: (path) => lookup(copiesMap, path),
      }, input.ancestors);
      const boundTold: ITold = {
        errors: boundRes.success ? [] : boundRes.errors,
        warnings: boundRes.warnings ?? [],
      };
      const assemble = () => AutoMovieGeometryModel.assemblePart({
        id: input.id,
        mass: "omit",
        ...(input.reference && { reference: input.reference }),
        root: record.root,
        drawn: record.drawn,
        ...readers,
      });
      const made = context.observe ? context.observe("partModel.assemblePart", assemble) : assemble();
      if (made.value === null || !record.root.slot) return joined(made, [boundTold, told]);
      const outcome = checkPartSlot(
        made.value, record.root.slot, { x: 0, y: 0, z: 0, w: 1 }, ["root"],
        AutoMovieGeometryModel.prepareSlotExtent(),
      );
      return joined(mount(made, outcome, ["root"]), [boundTold, told, { errors: outcome.errors, warnings: [] }]);
    },
  });

  // Keep geometry once. Narrow deferred mass work to what each consumer reads:
  // "body" computes only total mass and center of mass (`scene.body`, `dimensions.mass`),
  // and "model" computes per-part masses, moments and model properties without redundant
  // per-link inertia tables (rig making aggregates link inertia directly from parts).
  const finishMass = registerPartMass(registry);
  const bodyMassQuery = openPartQuery<
    IPartModelKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >(registry, () => ({
    name: "partModel.bodyMass",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (!compiled.value?.deferredMass) return compiled;
      return { ...compiled, value: finishMass(context, compiled.value, "body") };
    },
  }));

  const modelMassQuery = openPartQuery<
    IPartModelKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >(registry, () => ({
    name: "partModel.mass",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (!compiled.value?.deferredMass) return compiled;
      return { ...compiled, value: finishMass(context, compiled.value, "model") };
    },
  }));

  // Graph vertices include the selected owner. Equal local names under different
  // owners must not close a cycle or inherit one another's draw requirements.
  interface Vertex {
    readonly id: string;
  }
  const factsQuery = registry.register<Vertex, IPartFacts | null, Finding>({
    name: "partModel.facts",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const { id, scope } = JSON.parse(input.id) as IPartModelKey;
      const root: IAutoMoviePartUse | null = rootOf(context, id, scope);
      const enclosing = insidePart(id, scope);
      return {
        success: true,
        value: root?.part === undefined || root.part === null ? null : readPartFacts(root, (part) =>
          JSON.stringify(selectPart(context, part.id, part.scope, enclosing)), groupMeter()),
      };
    },
  });
  // Each open branch retains its own facts and the branches it actually read.
  // A back edge names its target without making a cyclic record dependency.
  interface Branch {
    readonly target: string;
    readonly facts: IPartFacts;
    readonly children: readonly Outline[];
  }
  interface Outline extends Vertex, IPartOutline {
    readonly seeded: boolean;
    readonly open?: Branch;
    readonly ring?: Readonly<Record<string, IPartOutline>>;
  }
  // Nested records receive fresh query contexts. Their forest stamp stays
  // fixed through a traversal and distinguishes a nested pin or overlay.
  const outlinePaths = new Map<number, Map<string, number>>();
  const outlineQuery = registry.register<Vertex, Outline, Finding>({
    name: "partModel.outline",
    frozen: true,
    settled: true,
    execute(context, { input }): { success: true; value: Outline } {
      const facts: IPartFacts | null = factsQuery(context, { input }).value;
      if (!facts) return { success: true, value: { ...input, seeded: false, draws: false, cyclic: false } };
      const { seeded } = facts;
      let draws: boolean = facts.draws;
      let target: string | undefined;
      const children: Outline[] = [];
      const stamp: number = registry.seen(context).forest.stamp;
      const outlining: Map<string, number> = outlinePaths.get(stamp) ?? new Map();
      if (!outlining.size) outlinePaths.set(stamp, outlining);
      outlining.set(input.id, outlining.size);
      try {
        for (const { id, reached } of facts.references) {
          let ancestor: string = id;
          if (!outlining.has(id)) {
            const child: Outline = readOutline(context, id);
            children.push(child);
            if (!child.open) {
              // An earlier traversal can already have settled this member.
              const member: IPartOutline | undefined = child.ring?.[input.id];
              if (member) return { success: true, value: { ...input, seeded, ...member, ring: child.ring } };
              draws ||= reached && !child.seeded && child.draws;
              continue;
            }
            ancestor = child.open.target;
          }
          // Close only at the earliest ancestor reached by any open branch.
          if (target === undefined || outlining.get(ancestor)! < outlining.get(target)!)
            target = ancestor;
        }
        if (target === undefined)
          return { success: true, value: { ...input, seeded, draws, cyclic: false } };
        const branch: Outline = {
          ...input, seeded, draws, cyclic: false, open: { target, facts, children },
        };
        return { success: true, value: target === input.id ? settle(context, branch) : branch };
      } finally {
        outlining.delete(input.id);
        if (!outlining.size) outlinePaths.delete(stamp);
      }
    },
  });

  // A surviving branch can lose its closing declaration after an edit. Keep
  // its new answer dependent on the missing edge without changing the branch.
  const reopen = openPartQuery<Vertex, Outline, Finding>(registry, () => ({
    name: "partModel.reopenOutline",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const branch: Outline | null = outlineQuery(context, { input }).value;
      return {
        success: true,
        value: branch?.open ? settle(context, branch) :
          branch ?? { ...input, seeded: false, draws: false, cyclic: false },
      };
    },
  }));

  function readOutline(context: IAutoMovieCompilerQueryContext, id: string): Outline {
    const answer: Outline | null = outlineQuery(context, { input: { id } }).value;
    if (!answer) return { id, seeded: false, draws: false, cyclic: false };
    if (!answer.open) return answer;
    const active: Map<string, number> | undefined = outlinePaths.get(registry.seen(context).forest.stamp);
    if (active?.has(answer.open.target)) return answer;
    // Overlapping cycles can point through several branches to the closing
    // record. Edits can remove a return path or change which branch closes.
    const seen: Set<string> = new Set([id]);
    let last: string = id;
    let target: string = answer.open.target;
    while (!seen.has(target)) {
      if (active?.has(target))
        return { ...answer, open: { ...answer.open, target } };
      seen.add(target);
      const owner: Outline | null = outlineQuery(context, { input: { id: target } }).value;
      if (!owner?.open) {
        const member: IPartOutline | undefined = owner?.ring?.[id];
        if (member) return { id, seeded: answer.seeded, ...member, ring: owner!.ring };
        break;
      }
      last = target;
      target = owner.open.target;
    }
    const closed: Outline | null = reopen(context, { input: { id: last } }).value;
    if (closed?.id === id) return closed;
    const member: IPartOutline | undefined = closed?.ring?.[id];
    if (member) return { id, seeded: answer.seeded, ...member, ring: closed!.ring };
    return reopen(context, { input: { id } }).value ?? settle(context, answer);
  }

  function settle(context: IAutoMovieCompilerQueryContext, root: Outline): Outline {
    const rows: Map<string, IPartFacts> = new Map();
    const pending: Outline[] = [root];
    while (pending.length) {
      const row: Outline = pending.pop()!;
      if (rows.has(row.id)) continue;
      if (row.open) {
        rows.set(row.id, row.open.facts);
        for (const child of row.open.children) pending.push(child);
      } else {
        const member: IPartOutline | undefined = row.ring?.[root.id];
        if (member) return { id: root.id, seeded: root.seeded, ...member, ring: row.ring };
        rows.set(row.id, { seeded: row.seeded, draws: row.draws, references: [] });
      }
    }
    const ring: Record<string, IPartOutline> = Object.create(null);
    // Only a changed entry or a cut edge can lead outside the retained branches.
    const result: IPartOutline = outlinePartModel(
      root.id,
      (id) => rows.get(id) ?? factsQuery(context, { input: { id } }).value,
      (id, outline) => { ring[id] = outline; },
    );
    return { id: root.id, seeded: root.seeded, ...result, ...(result.cyclic && { ring }) };
  }

  interface ILocalUse {
    readonly root: IAutoMoviePartUse;
    readonly drawn: IBoundPartTree["drawn"];
  }
  const emptyDraw: IBoundPartTree["drawn"] = {
    dimensions: {}, provenance: { units: {}, bands: {}, models: {}, figures: {} },
  };
  const assembleUseStructure = openPartQuery<
    ILocalUse,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >(registry, () => ({
    name: "partModel.assembleUseStructure",
    frozen: true,
    settled: true,
    execute: (context, { input }) => {
      const assemble = () => AutoMovieGeometryModel.assemblePart({
        id: "root",
        mass: "omit",
        root: input.root,
        drawn: input.drawn,
        formsOf: (input) => formsQuery(context, { input }),
      });
      return context.observe ? context.observe("partModel.assemblePart", assemble) : assemble();
    },
  }));

  // A copy or a registered reference can depend on its occurrence. Only a fully
  // bound tree can share its local geometry across placements and frame edits.
  const assembleUse = openPartQuery<
    ILocalUse,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >(registry, () => ({
    name: "partModel.assembleUse",
    frozen: true,
    settled: true,
    execute: (context, { input }) => {
      const structural = projectPartStructure(input.root);
      const assembled = assembleUseStructure(context, { input: { ...input, root: structural } });
      if (assembled.value === null || structural === input.root || input.root.part.type === "leaf")
        return assembled;
      const errors: Relative[] = [];
      const coats = collectPartCoats();
      const looks = extractPartLookMap("root", input.root, undefined, undefined, coats.visit);
      coats.apply(looks, () => assembled.value, errors);
      const nextScene = applyPartLookMap(
        assembled.value.scene,
        looks,
        assembled.value,
      );
      const value = paintedPart(assembled.value, nextScene);
      const result = value === assembled.value ? assembled : { ...assembled, value };
      return errors.length ? joined(result, [{ errors, warnings: [] }]) : result;
    },
  }));

  function mount(
    made: ReturnType<typeof AutoMovieGeometryModel.assemblePart>,
    outcome: ISlotCheckOutcome,
    at: readonly string[],
  ): ReturnType<typeof AutoMovieGeometryModel.assemblePart> {
    try {
      const value = outcome.mountPort
        ? rebaseCompiledPart(outcome.compiled, outcome.mountPort)
        : outcome.compiled;
      return value === made.value ? made : { ...made, value };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      // Geometry prefixes a space use with its occurrence on return.
      const finding: Relative = {
        domain: "compiler", producer: "partModel.slot", severity: "error", kind: "range",
        path: "", segments: [...at, "slot", "demand", "mount"], sources: [], iterations: [],
        value: null, expected: "Mass properties representable in the receiving frame",
        reason: error.message, fix: "Reduce the mass or dimensions of the mounted part.",
      };
      return { ...made, success: false, value: null, errors: [...(made.success ? [] : made.errors), finding] };
    }
  }

  function placeLocal(
    context: IAutoMovieCompilerQueryContext,
    root: IAutoMoviePartUse,
    id: string,
    drawn?: IBoundPartTree["drawn"],
  ): ReturnType<typeof AutoMovieGeometryModel.scopePartResult> {
    // The caller checks and mounts the receiver after scoping. Nested slots
    // still constrain assembly and stay in the local geometry key.
    let local = root;
    if (root.slot !== undefined) {
      const { slot: _slot, ...filling } = root;
      local = filling;
    }
    const placed = AutoMovieGeometryModel.scopePartResult(
      assembleUse(context, { input: { root: local, drawn: drawn ?? emptyDraw } }), id,
    );
    // Qualification renames a root leaf from the physical part table. Its
    // material bindings must therefore be applied to the newly named parts.
    if (!placed?.value || root.part.type !== "leaf") return placed;
    const errors: Relative[] = [];
    const coats = collectPartCoats();
    const looks = extractPartLookMap(id, root, undefined, undefined, coats.visit);
    coats.apply(looks, () => placed.value, errors);
    const scene = applyPartLookMap(placed.value.scene, looks, placed.value);
    const value = paintedPart(placed.value, scene);
    const result = value === placed.value ? placed : { ...placed, value };
    return errors.length ? joined(result, [{ errors, warnings: [] }]) : result;
  }

  function assemblePlaced(
    id: string,
    tree: IBoundPartTree,
    rootKey: string,
    readers: ReturnType<typeof openModels>["readers"],
  ): ReturnType<typeof AutoMovieGeometryModel.assemblePart> {
    const made = AutoMovieGeometryModel.assemblePart({
      id, mass: "omit", root: projectPartStructure(tree.root), drawn: tree.drawn, ...readers,
      resolveCopy: (path) => {
        const copy = readers.resolveCopy(path);
        return copy && projectPartStructure(copy);
      },
    });
    if (!made.value) return made;
    const errors: Relative[] = [];
    const coats = collectPartCoats();
    const looks = extractPartLookMap(rootKey, tree.root, tree.copies, undefined, coats.visit, id);
    coats.apply(looks, () => made.value, errors);
    const scene = applyPartLookMap(made.value.scene, looks, made.value);
    const value = paintedPart(made.value, scene);
    return errors.length
      ? { ...made, success: false, value, errors: [...(made.success ? [] : made.errors), ...errors] }
      : { ...made, value };
  }

  const spaceQuery = openPartQuery<
    IPartSpaceKey,
    IAutoMovieGeometryPartSpaceCompiled,
    Finding,
    IAutoMovieGeometryPartSpaceCompiled | null
  >(registry, () => ({
    name: "partModel.space",
    frozen: true,
    settled: true,
    execute(context, { input: { space, replaced } }) {
      const { models, readers, told } = openModels(context, undefined, null, {
        referenceAt: (path) => bound.referenceAt(path),
        copyAt: (path) => bound.copyAt(path),
      });
      const bound: IBoundPartSpace = bindPartSpace(space, models);
      const mounts = new Map<string, ISlotCheckOutcome>();
      const measureExtent = AutoMovieGeometryModel.prepareSlotExtent();
      const resolved = AutoMovieGeometryModel.resolvePartSpace({
        space: bound.space,
        mass: "omit",
        ...readers,
        resolveCompiled: (id, [, ...inside], path) =>
          readers.resolveCompiled(id, [JSON.stringify(path), ...inside]),
        resolveCopy: ([, ...inside], path) =>
          readers.resolveCopy([JSON.stringify(path), ...inside]),
        assembleUse(declared, path) {
          // Binding already reported the missing source at this occurrence.
          if (declared.part === undefined || declared.part === null)
            return { success: false, value: null, errors: [] };
          const key = JSON.stringify(path);
          // A keyed placement supplies its own draw, scale and slot bindings.
          const binding = bound.useAt(key);
          const tree = binding?.tree;
          let root = declared;
          if (binding)
            root = binding.keyed ? binding.tree.root : binding.tree.copyAt([binding.root]) ?? declared;
          if (root.part === undefined || root.part === null)
            return { success: false, value: null, errors: [] };
          const slot = root.slot;
          const align = slot?.demand?.mount !== undefined || slot?.names !== undefined;
          const placement = tree?.placement ? binding : undefined;
          const independent = !placement?.tree.mounted && tree !== undefined &&
            tree.copies.size === 0 && tree.references.size === 0;
          if (!placement && !independent && !align) return undefined;
          const id = path.join("/");
          const shared = independent ? placeLocal(context, root, id, placement?.tree.drawn) : undefined;
          const local = shared ?? (placement
            ? assemblePlaced(id, placement.tree, placement.root, {
                ...readers,
                resolveCompiled: (name, [, ...inside]) => readers.resolveCompiled(name, [key, ...inside]),
                resolveCopy: ([, ...inside]) => readers.resolveCopy([key, ...inside]),
              })
            : undefined);
          if (!slot || !align) return local;
          // Geometry resolves child ports, stations and riding anchors while placing
          // the assembly. Present its ports and solids in the receiving frame now.
          const made = local ?? AutoMovieGeometryModel.assemblePart({
            id, root, mass: "omit", ...readers,
            resolveCompiled: (name, [, ...inside]) => readers.resolveCompiled(name, [key, ...inside]),
            resolveCopy: ([, ...inside]) => readers.resolveCopy([key, ...inside]),
          });
          if (made.value === null) return made;
          // The rotation relative to the receiver is known only after placement.
          // Map the receiver now. Validate all demands together once placement is known.
          const outcome = checkPartSlot(
            made.value,
            { ...slot, prior: [], demand: slot.demand?.mount === undefined ? {} : { mount: slot.demand.mount } },
            { x: 0, y: 0, z: 0, w: 1 }, [], measureExtent,
          );
          mounts.set(key, outcome);
          return mount(made, outcome, []);
        },
        scaleOf: (path) => bound.scaleAt(path),
        replacedPaths: replaced,
      });
      if (resolved.value === null || !bound.mayHaveSlots) return joined(resolved, [bound, told]);
      const slotted = applySpaceSlots(bound.space, resolved.value, measureExtent, mounts, bound.copyAt);
      const nextResolved = slotted.compiled === resolved.value
        ? resolved
        : { ...resolved, value: slotted.compiled };
      return joined(nextResolved, [bound, told, { errors: slotted.errors, warnings: [] }]);
    },
  }));

  // Place each resting occurrence's solids once per compiled space across all openings and states.
  const spaceSolidsQuery = openPartQuery<
    IAutoMovieGeometryPartSpaceCompiled,
    readonly IAutoMoviePhysicalShape[],
    Finding,
    readonly IAutoMoviePhysicalShape[] | null
  >(registry, () => ({
    name: "partModel.spaceSolids",
    frozen: true,
    settled: true,
    execute(_context, { input: compiled }) {
      const solids: IAutoMoviePhysicalShape[] = [];
      visitRestingSolids(compiled, (_path, shapes) => {
        for (const shape of shapes) solids.push(shape);
      });
      return { success: true, value: solids };
    },
  }));

  const prepared = openingBlockers(registry);
  // Filter placed space solids once per opening by its wall-frame XY passage extent.
  const openingBlockersQuery = openPartQuery<
    IPartOpeningKey,
    readonly IAutoMoviePhysicalShape[],
    Finding,
    readonly IAutoMoviePhysicalShape[] | null
  >(registry, () => ({
    name: "partModel.openingBlockers",
    frozen: true,
    settled: true,
    execute(context, { input: { compiled, path } }) {
      const key: string = JSON.stringify(path);
      if (!Object.hasOwn(compiled.openingsByPath, key))
        return { success: true, value: [] };
      const placed = spaceSolidsQuery(context, { input: compiled });
      if (!placed.success || placed.value === null) return placed;
      return {
        success: true,
        value: prepared.select(context, compiled.openingsByPath[key]!, placed.value),
      };
    },
  }));

  function rootOf(
    context: IAutoMovieCompilerQueryContext,
    id: string,
    scope: IPartModelKey["scope"],
  ): IAutoMoviePartUse | null {
    return (context.member("part-model", id, scope)?.field("root")?.value ??
      null) as IAutoMoviePartUse | null;
  }

  /**
   * Read the models that a tree or a space refers to: as they are declared, and compiled under
   * what an occurrence gives to them. Bind findings at each authored occurrence.
   *
   * @param own Id of the model that is being compiled. A reference to it is left to the
   *   assembler, which tells the cycle.
   */
  function openModels(
    context: IAutoMovieCompilerQueryContext,
    scope: IPartModelKey["scope"],
    own: string | null,
    occurrences: IPartOccurrences,
    ancestors?: readonly string[],
  ): {
    readonly models: IPartModelSource;
    readonly readers: Required<
      Pick<
        IAutoMovieGeometryPartInput,
        "resolve" | "resolveCompiled" | "resolveCopy" | "formsOf" | "resolveCarrier"
      >
    >;
    readonly told: ITold;
  } {
    const errors: Relative[] = [];
    const warnings: Relative[] = [];
    type Looks = readonly (readonly [string, IPartLookEntry])[];
    const colored = new Map<IAutoMovieGeometryPartCompiled, Map<Looks, IAutoMovieGeometryPartCompiled>>();
    const enclosing = own === null ? scope : insidePart(own, scope);
    function carrier(
      mount: NonNullable<IAutoMoviePartUse["attach"]>,
      source: readonly (string | number)[],
      names?: readonly string[],
    ): ReturnType<typeof readPartCarrier> {
      const key = own === null ? undefined
        : JSON.stringify(["part-model", own, scope?.map(({ type, id }) => [type, id]) ?? []]);
      const entered = key !== undefined && !activeMounts.has(key);
      if (entered) activeMounts.add(key);
      try {
        return readPartCarrier(context, enclosing, mount, source, activeMounts, errors, warnings, names);
      } finally {
        if (entered) activeMounts.delete(key);
      }
    }
    // Geometry asks for a raw root after resolving the occurrence. Bound uses
    // already carry inherited detail. Only a cycle requires a raw traversal.
    let raw: IPartModelKey | undefined;
    // A tree names one model at many places, and each of them asks.
    const roots: Map<string, IAutoMoviePartUse | null> = new Map();
    const outlines: Map<string, IPartOutline> = new Map();
    let component: Outline["ring"];
    const resolve: IPartModelSource["resolve"] = (id, owners) => {
      const input = partKey(id, owners);
      const key = JSON.stringify(input);
      let root: IAutoMoviePartUse | null | undefined = roots.get(key);
      if (root === undefined) {
        root = structureRootQuery(context, { input }).value;
        roots.set(key, root);
      }
      return root;
    };
    return {
      told: { errors, warnings },
      models: {
        visitGroup: groupMeter(),
        draw: (...input) => drawQuery(context, { input }).value,
        measure: (mount, source, names) => carrier(mount, source, names)?.measured,
        select: (id, explicit) => selectPart(context, id, explicit, enclosing),
        resolve,
        outline: (name, owners) => {
          const id = JSON.stringify(partKey(name, owners));
          let outline: IPartOutline | undefined = outlines.get(id) ?? component?.[id];
          if (outline === undefined) {
            const answer: Outline = readOutline(context, id);
            if (answer.ring) component = answer.ring;
            outline = { cyclic: answer.cyclic, draws: answer.draws };
            outlines.set(id, outline);
          }
          return outline;
        },
        drawn: (id, given, owners) =>
          bindQuery(context, {
            input: { ...partKey(id, owners), ...(given !== undefined && { given }) },
          }).value?.drawn,
        dropped: (id, given, owners) =>
          bindQuery(context, {
            input: { ...partKey(id, owners), ...(given !== undefined && { given }) },
          }).value?.dropped,
      },
      readers: {
        resolveCarrier: (mount, source = ["root", "attach"]) => carrier(mount, source)?.placement ?? null,
        resolve: (id) => raw?.id === id ? rootOf(context, id, raw.scope) : null,
        formsOf: (input) => formsQuery(context, { input }),
        resolveCopy: (path) => occurrences.copyAt(path) ?? null,
        resolveCompiled: (id, path) => {
          const reference = occurrences.referenceAt(path);
          const { given } = reference ?? {};
          const owners = reference ? reference.scope : scope;
          const key = childKey({
            ...partKey(id, owners), ...(given && { given }),
          }, reference, own, scope, ancestors);
          if (key === null) {
            // Do not recursively enter the session record being assembled.
            // Geometry diagnoses the cycle on its active reference path.
            raw = partKey(id, owners);
            return null;
          }
          if (!reference && raw) {
            raw = selectPart(context, id, undefined, insidePart(raw.id, raw.scope));
            return null;
          }
          raw = undefined;
          if (context.member("part-model", id, owners) === undefined) return null;
          // This callback always supplies a child of assemblePart, even for
          // an anonymous placed assembly. Its enclosing total owns open shares.
          const made = compileQuery(context, { input: { ...key, reference: true } });
          if (!made.success || made.warnings?.length) {
            const from = (finding: Relative): Relative => throughReference(finding, reference);
            if (!made.success) errors.push(...made.errors.map(from));
            if (made.warnings) warnings.push(...made.warnings.map(from));
          }
          if (own !== null || made.value === null) return made.value;
          // Distinct declarations may share structural tables and differ in paint.
          const look = lookQuery(context, { input: { ...key, reference: true } });
          if (!look.success)
            for (const error of look.errors) errors.push(throughReference(error, reference));
          const refLook = look.value;
          if (!refLook) return made.value;
          let finishes = colored.get(made.value);
          const previous = finishes?.get(refLook);
          if (previous) return previous;
          const scene = applyPartLookMap(
            made.value.scene,
            new Map<string, IPartLookEntry>(refLook),
            made.value,
            true,
          );
          const result = paintedPart(made.value, scene);
          if (!finishes) colored.set(made.value, finishes = new Map());
          finishes.set(refLook, result);
          return result;
        },
      },
    };
  }

  function throughReference(finding: Relative, reference?: IBoundPartReference): Relative {
    if (!reference?.at.length) return finding;
    const via: IAutoMovieCompilerRegistry.IHop[] = [];
    for (const iteration of reference.iterations ?? [])
      via.push({ segments: [], iteration });
    via.push({ segments: reference.at }, ...(finding.via ?? []));
    return { ...finding, via };
  }

  /** Give an answer of geometry together with what was told before it, preserving order without duplicating identical findings. */
  function joined<Value>(
    made: IAutoMovieResult<
      Value,
      IAutoMovieCompilerFinding<Finding>,
      Value | null
    >,
    before: readonly ITold[],
  ): IAutoMovieResult<Value, Relative, Value | null> {
    const dedupe = (list: readonly Relative[]): Relative[] => {
      const seen = new Map<string, Relative[]>();
      const out: Relative[] = [];
      for (const one of list) {
        const key = JSON.stringify([one.kind, one.producer, one.via, one.segments, one.reason]);
        const prior = seen.get(key);
        if (prior?.some((other) => equalValues(other, one))) continue;
        if (prior) prior.push(one);
        else seen.set(key, [one]);
        out.push(one);
      }
      return out;
    };
    const errors: Relative[] = dedupe([
      ...before.flatMap((one) => one.errors),
      ...(made.success ? [] : made.errors.map(toRelativePartFinding)),
    ]);
    const warnings: Relative[] = dedupe([
      ...before.flatMap((one) => one.warnings),
      ...(made.warnings ?? []).map(toRelativePartFinding),
    ]);
    const beside = warnings.length === 0 ? {} : { warnings };
    return errors.length === 0 && made.value !== null
      ? { success: true, value: made.value, ...beside }
      : { success: false, value: made.value, errors, ...beside };
  }

  // Clearance and display use the same replacement meshes and seam decisions.
  // Neither the surface nor its admission depends on the scene's aggregate body.
  const surfaceQuery = openPartQuery<
    IPartModelKey,
    NonNullable<ReturnType<IPartModelQueries["drawing"]>["value"]>,
    Finding,
    ReturnType<IPartModelQueries["drawing"]>["value"]
  >(registry, () => ({
    name: "partModel.surface",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const failedPriorDraw: boolean =
        !compiled.success &&
        compiled.errors.some(
          (err) => err.producer === "model.draw" || err.producer === "partModel.bind",
        );
      const realized = AutoMovieGeometryModel.realizePartAppearance(
        compiled.value,
        {
          drawingOf: (form) => drawingQuery(context, { input: form }),
          ...(failedPriorDraw ? { allowEmpty: true } : {}),
        },
      );
      const { scene, joints, fixedParts, model } = compiled.value;
      const value = { scene: realized.value ?? scene, joints, fixedParts, lines: model.spans };
      const errors: Relative[] = [
        ...(compiled.success ? [] : compiled.errors),
        ...(realized.success ? [] : realized.errors.map(toRelativePartFinding)),
      ];
      const warnings: Relative[] = [
        ...(compiled.warnings ?? []),
        ...(realized.warnings ? realized.warnings.map(toRelativePartFinding) : []),
      ];
      const beside = warnings.length > 0 ? { warnings } : {};
      return errors.length === 0 && realized.value !== null
        ? { success: true, value, ...beside }
        : { success: false, value, errors, ...beside };
    },
  }));

  const appearanceQuery = openPartQuery<
    IPartModelKey,
    IAutoMovieModel,
    Finding,
    IAutoMovieModel | null
  >(registry, () => ({
    name: "partModel.appearance",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const drawing = surfaceQuery(context, { input });
      if (drawing.value === null)
        return { success: false, value: null, errors: drawing.success ? [] : drawing.errors,
          ...(drawing.warnings && { warnings: drawing.warnings }) };
      // The surface already carries the assembly findings. Painting needs its
      // occurrence bindings, while a physical reader requests the body separately.
      const compiled = compileQuery(context, { input }).value!;
      const { scene } = drawing.value;
      const looks = lookQuery(context, { input });
      const value = applyPartLookMap(
        scene,
        new Map<string, IPartLookEntry>(looks.value),
        compiled,
      );
      if (!looks.success)
        return {
          success: false, value,
          errors: [...(drawing.success ? [] : drawing.errors), ...looks.errors],
          ...(drawing.warnings && { warnings: drawing.warnings }),
        };
      return { ...drawing, value };
    },
  }));

  // The declarations own the findings. Only the shape, placement and fill channels determine the mass rows.
  const measureFills = openPartQuery<
    Parameters<typeof AutoMovieGeometryModel.measurePartFills>[0],
    IAutoMovieModelProducts["fills"],
    Finding,
    IAutoMovieModelProducts["fills"] | null
  >(registry, () => ({
    name: "partModel.measureFills",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => AutoMovieGeometryModel.measurePartFills(input),
  }));
  const fillsQuery = openPartQuery<
    IPartModelKey,
    IAutoMovieModelProducts["fills"],
    Finding,
    IAutoMovieModelProducts["fills"] | null
  >(registry, () => ({
    name: "partModel.fills",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const { parts, outputs } = compiled.value.scene;
      if (!outputs?.some(({ to }) => to.type === "fill" && (to.mass !== undefined || to.density !== undefined)))
        return { ...compiled, value: [] };
      const measured = measureFills(context, { input: { scene: {
        parts: parts.map(({ id, geometry, transform }) => ({ id, geometry: restGeometry(geometry), transform })),
        outputs,
      } } });
      const errors: Relative[] = [
        ...(compiled.success ? [] : compiled.errors),
        ...(measured.success ? [] : measured.errors),
      ];
      const warnings: Relative[] = [
        ...(compiled.warnings ?? []),
        ...(measured.warnings ?? []),
      ];
      const beside = warnings.length > 0 ? { warnings } : {};
      if (errors.length === 0 && measured.value !== null)
        return { success: true, value: measured.value, ...beside };
      return {
        success: false,
        value: measured.value ?? [],
        errors,
        ...beside,
      };
    },
  }));

  const measureExtent = openPartQuery<
    Parameters<typeof AutoMovieGeometryModel.restExtent>[0],
    IAutoMovieModelProducts.IExtent,
    never,
    never
  >(registry, () => ({
    name: "partModel.measureExtent",
    frozen: true,
    settled: true,
    execute: (_context, { input }) => ({
      success: true,
      value: AutoMovieGeometryModel.restExtent(input),
    }),
  }));
  const restExtentQuery = openPartQuery<
    IPartModelKey,
    IAutoMovieModelProducts.IExtent | null,
    Finding,
    IAutoMovieModelProducts.IExtent | null
  >(registry, () => ({
    name: "partModel.restExtent",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const extent: IAutoMovieModelProducts.IExtent | null =
        compiled.value.scene.parts.length > 0
          ? measureExtent(context, {
              input: compiled.value.scene.parts.map(({ geometry, transform }) => ({
                geometry: restGeometry(geometry), transform,
              })),
            }).value
          : null;
      return compiled.success
        ? {
            success: true,
            value: extent,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          }
        : {
            success: false,
            value: extent,
            errors: compiled.errors,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          };
    },
  }));

  const sitesQuery = openPartQuery<
    IPartModelKey,
    readonly IAutoMovieSite[],
    Finding,
    readonly IAutoMovieSite[] | null
  >(registry, () => ({
    name: "partModel.sites",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const { sites, model } = compiled.value;
      const projected: readonly IAutoMovieSite[] = model.affordances.map((affordance) => {
        const { link, frame } = sites[affordance.id]!;
        return { id: affordance.id, link, affordance: { ...affordance, frame } };
      });
      return compiled.success
        ? {
            success: true,
            value: projected,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          }
        : {
            success: false,
            value: projected,
            errors: compiled.errors,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          };
    },
  }));

  const freedomsQuery = openPartQuery<
    IPartModelKey,
    IAutoMovieModelProducts["freedoms"],
    Finding,
    IAutoMovieModelProducts["freedoms"] | null
  >(registry, () => ({
    name: "partModel.freedoms",
    frozen: true,
    settled: true,
    execute(context, { input }) {
      const compiled = compileQuery(context, { input });
      if (compiled.value === null)
        return {
          success: false,
          value: null,
          errors: compiled.success ? [] : compiled.errors,
          ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
        };
      const freedoms = AutoMovieGeometryModel.partFreedoms(compiled.value);
      return compiled.success
        ? {
            success: true,
            value: freedoms,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          }
        : {
            success: false,
            value: freedoms,
            errors: compiled.errors,
            ...(compiled.warnings ? { warnings: compiled.warnings } : {}),
          };
    },
  }));

  interface IPartUseKey {
    readonly id: string;
    readonly use: IAutoMoviePartUse;
    readonly scope?: readonly IAutoMovieCompilerOwner[];
    readonly seed?: number;
  }

  const partUseQuery = openPartQuery<
    IPartUseKey,
    IAutoMovieGeometryPartCompiled,
    Finding,
    IAutoMovieGeometryPartCompiled | null
  >(registry, () => ({
    name: "partModel.partUse",
    frozen: true,
    settled: true,
    execute(context, { input: { id, use, scope, seed } }) {
      if (use.copies !== undefined) return singularUse(["copies"], use.copies.length);
      const hasNoOverrides = Object.keys(use).every((key) => key === "part" || key === "location");
      if (use.part?.type === "reference" && hasNoOverrides && seed === undefined) {
        const targetKey = selectPart(context, use.part.id, use.part.scope, scope);
        const compiled = compileQuery(context, { input: targetKey });
        const scoped = AutoMovieGeometryModel.scopePartResult(compiled, id);
        if (scoped !== undefined) {
          if (scoped.value === null) return scoped;
          const look = lookQuery(context, { input: targetKey });
          const rekeyed = new Map<string, IPartLookEntry>();
          for (const [key, value] of look.value ?? []) {
            const path = JSON.parse(key) as readonly unknown[];
            rekeyed.set(JSON.stringify([id, ...path.slice(1)]), value);
          }
          const target = scoped.value;
          const scene = applyPartLookMap(target.scene, rekeyed, target);
          const value = paintedPart(target, scene);
          return joined({ ...scoped, value }, [{
            errors: look.success ? [] : look.errors,
            warnings: look.warnings ?? [],
          }]);
        }
      }
      const given = seed !== undefined ? { values: {}, units: {}, seed } : undefined;
      const occurrences: IPartOccurrences = {
        copyAt: (path) => bound.copyAt(path),
        referenceAt: (path) => bound.referenceAt(path),
      };
      const { models, readers, told } = openModels(context, scope, null, occurrences);
      const bound: IBoundPartTree = bindPartTree(id, use, models, given);
      if (bound.root.part === undefined || bound.root.part === null)
        return joined<IAutoMovieGeometryPartCompiled>(
          { success: false, value: null, errors: [] },
          [bound, told],
        );
      const local = !bound.mounted && bound.copies.size === 0 && bound.references.size === 0
        ? placeLocal(context, bound.root, id, bound.placement ? bound.drawn : undefined)
        : undefined;
      const assembledWithLook = local ?? assemblePlaced(id, bound, id, readers);
      if (assembledWithLook.value === null || bound.root.slot === undefined)
        return joined(assembledWithLook, [bound, told]);
      const outcome = checkPartSlot(
        assembledWithLook.value,
        bound.root.slot,
        { x: 0, y: 0, z: 0, w: 1 },
        [],
        AutoMovieGeometryModel.prepareSlotExtent(),
      );
      return joined(mount(assembledWithLook, outcome, []), [bound, told, { errors: outcome.errors, warnings: [] }]);
    },
  }));

  type Law = Parameters<IPartModelQueries["law"]>[2];
  interface ILawKey {
    readonly key: IPartModelKey;
    readonly type: Law;
  }
  const law = openPartQuery<
    ILawKey, IAutoMovieModelProducts[Law], Finding, IAutoMovieModelProducts[Law] | null
  >(registry, () => ({
    name: "partModel.law",
    frozen: true,
    settled: true,
    execute(context, { input: { key, type } }) {
      const compiled = compileQuery(context, { input: key });
      if (!compiled.value) return { ...compiled, success: false, errors: compiled.success ? [] : compiled.errors, value: null };
      return joined<IAutoMovieModelProducts[Law]>(AutoMovieGeometryPartLaws[type](compiled.value), [{
        errors: compiled.success ? [] : compiled.errors, warnings: compiled.warnings ?? [],
      }]);
    },
  }));

  /** The painted surface carries the same structural findings as the mass projection. */
  function snapshot(
    context: IAutoMovieCompilerQueryContext,
    input: IPartModelKey,
    mass: boolean,
    display: boolean,
  ): ReturnType<IPartModelQueries["compile"]> {
    const compiled = mass ? modelMassQuery(context, { input }) : compileQuery(context, { input });
    if (!display || !compiled.value) return compiled;
    const painted = appearanceQuery(context, { input });
    if (!painted.value) return { ...painted, success: false, errors: painted.success ? [] : painted.errors, value: null };
    // Appearance includes the complete structural findings. Finishing mass only
    // changes the value, so merging those findings again would repeat the work.
    const value = paintedPart(compiled.value, { ...painted.value, body: compiled.value.scene.body });
    return { ...painted, value };
  }

  return {
    boundRoot(context, key) {
      const result = structureQuery(context, { input: key });
      return result.success
        ? { ...result, value: result.value.root }
        : { ...result, value: result.value?.root ?? null };
    },
    law: (context, key, type) => law(context, { input: { key, type } }),
    publish(context, key, service) {
      const compiled = snapshot(context, key, true, true);
      if (!compiled.value) return { ...compiled, success: false, errors: compiled.success ? [] : compiled.errors, value: null };
      const revision: number = registry.seen(context).forest.revision;
      return { ...compiled, value: AutoMovieGeometryModel.publishPart(service, compiled.value, revision) };
    },
    prepare(context, key, request, service) {
      const { mass, display } = partReaderDemand(request);
      const compiled = snapshot(context, key, mass, display);
      if (!compiled.value) return { ...compiled, success: false, errors: compiled.success ? [] : compiled.errors, value: null };
      const revision: number = registry.seen(context).forest.revision;
      return joined(AutoMovieGeometryModel.preparePartModel(service, compiled.value, request, revision), [{
        errors: compiled.success ? [] : compiled.errors, warnings: compiled.warnings ?? [],
      }]);
    },
    rig: registerPartRig(registry),
    compile: (context, key, mass) => {
      switch (mass) {
        case "omit":
          return compileQuery(context, { input: key });
        case "body":
          return bodyMassQuery(context, { input: key });
        case "model":
        case undefined:
          return modelMassQuery(context, { input: key });
      }
    },
    drawing: (context, key) => surfaceQuery(context, { input: key }),
    appearance: (context, key) => appearanceQuery(context, { input: key }),
    fills: (context, key) => fillsQuery(context, { input: key }),
    restExtent: (context, key) => restExtentQuery(context, { input: key }),
    sites: (context, key) => sitesQuery(context, { input: key }),
    freedoms: (context, key) => freedomsQuery(context, { input: key }),
    space: (context, key) => spaceQuery(context, { input: key }),
    partUse: (context, key) => partUseQuery(context, { input: key }),
    openingBlockers: (context, key) => openingBlockersQuery(context, { input: key }),
    preparePassage: prepared.prepare,
  };
}

const EMPTY_OCCURRENCES: IPartOccurrences = {
  copyAt: () => undefined,
  referenceAt: () => undefined,
};

/** An explicit path is exact. Otherwise each missed inner declaration is a dependency. */
function selectPart(
  context: IAutoMovieCompilerQueryContext,
  id: string,
  explicit: IPartModelKey["scope"],
  enclosing: IPartModelKey["scope"],
): IPartModelKey {
  if (explicit !== undefined) return partKey(id, explicit);
  let scope = enclosing;
  while (scope?.length && !context.member("part-model", id, scope))
    scope = scope.slice(0, -1);
  return partKey(id, scope);
}

/** A parent reads the compiled tables while a direct display reads the scene. */
function paintedPart(
  compiled: IAutoMovieGeometryPartCompiled,
  scene: IAutoMovieGeometryPartCompiled["scene"],
): IAutoMovieGeometryPartCompiled {
  return scene === compiled.scene ? compiled : {
    ...compiled,
    scene,
    model: { ...compiled.model, parts: scene.parts, materials: scene.materials },
    ...(scene.drawingGroups && { drawingGroups: scene.drawingGroups }),
  };
}

function insidePart(id: string, scope: IPartModelKey["scope"]): readonly IAutoMovieCompilerOwner[] {
  return [...(scope ?? []), { type: "part-model", id }];
}

/** At rest, both the volume and the extent read the triangles before any morph or skinning. */
function restGeometry(geometry: IAutoMovieGeometry): IAutoMovieGeometry {
  if (geometry.type !== "mesh") return geometry;
  const { positions, indices } = geometry.mesh;
  return { type: "mesh", mesh: { positions, indices, normals: null, uvs: null, skin: null } };
}

type Build = typeof AutoMovieGeometryModel.buildForms;
type Draw = typeof AutoMovieGeometryModel.drawForm;

/** Findings that go along with an answer. */
interface ITold {
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
}

/** Multiplicity belongs to the enclosing placement, before this singular lookup. */
function singularUse(segments: readonly string[], count: number) {
  const error: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> = {
    domain: "compiler",
    producer: "partModel.compile",
    kind: "unsupported",
    severity: "error",
    path: "",
    segments,
    sources: [],
    iterations: [],
    value: count,
    expected: "One part use without a copies list",
    reason: "A single model cannot stand for a list of keyed copies.",
    fix: "Place the copies in a space or remove the list from this use.",
  };
  return { success: false, value: null, errors: [error] } as const;
}
