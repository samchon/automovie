import type { IAutoMovieHumanInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import type { IAutoMovieCompilerGenerator } from "../../session";
import { box } from "../test/box";
import { countInstalls } from "../test/countInstalls";
import { DECLARATION_KINDS } from "../test/DECLARATION_KINDS";
import { stillFilm } from "../test/stillFilm";
import { createSession } from "./createSession";
import type { IRegisteredKind } from "./IRegisteredKind";
import type { IServices } from "./IServices";
import { productionServices } from "./productionServices";
import { sessionKinds } from "./sessionKinds";

interface IObservedGenerator {
  readonly generator: IAutoMovieCompilerGenerator;
  readonly reads: Record<string, number>;
  readonly probes: string[];
  readonly calls: { install: number; product: number };
}

function observedGenerator(
  version: string,
  products: Record<string, readonly string[]>,
  options?: {
    readonly staging?: Record<string, unknown>;
    readonly rows?: Record<string, unknown>;
    readonly durability?: Record<string, 0 | 1 | 2>;
  },
): IObservedGenerator {
  const reads: Record<string, number> = {};
  const probes: string[] = [];
  const calls = { install: 0, product: 0 };
  const bump = (name: string): void => {
    reads[name] = (reads[name] ?? 0) + 1;
  };
  const wrap = <T extends object>(label: string, target: T): T =>
    new Proxy(target, {
      ownKeys(inner) {
        probes.push(label + ":ownKeys");
        return Reflect.ownKeys(inner);
      },
      getOwnPropertyDescriptor(inner, key) {
        probes.push(label + ":descriptor");
        return Reflect.getOwnPropertyDescriptor(inner, key);
      },
      get(inner, key, receiver) {
        if (typeof key === "string") probes.push(label + ":get:" + key);
        return Reflect.get(inner, key, receiver);
      },
    });
  const productRecord = wrap("products", { ...products });
  const stagingRecord = options?.staging ? wrap("staging", { ...options.staging }) : undefined;
  const rowsRecord = options?.rows ? structuredClone(options.rows) : {};
  const install = () => {
    ++calls.install;
    return () => ({
      product: (() => {
        ++calls.product;
        return { success: true, value: null };
      }) as never,
    });
  };
  const source = {} as IAutoMovieCompilerGenerator;
  Object.defineProperties(source, {
    version: { enumerable: true, get() { bump("version"); return version; } },
    products: { enumerable: true, get() { bump("products"); return productRecord; } },
    rows: { enumerable: true, get() { bump("rows"); return rowsRecord; } },
    durability: { enumerable: true, get() { bump("durability"); return options?.durability ?? {}; } },
    staging: { enumerable: true, get() { bump("staging"); return stagingRecord; } },
    archives: { enumerable: true, get() { bump("archives"); return undefined; } },
    install: { enumerable: true, get() { bump("install"); return install; } },
  });
  return { generator: source, reads, probes, calls };
}

const SNAPSHOT_READS = {
  version: 1, products: 1, rows: 1, durability: 1, staging: 1, archives: 1, install: 1,
} as const;

function findingsOf(result: {
  readonly success: boolean;
  readonly errors?: readonly unknown[];
  readonly warnings?: readonly unknown[];
}): { readonly errors?: readonly unknown[]; readonly warnings?: readonly unknown[] } {
  return {
    ...(result.success ? {} : { errors: result.errors }),
    ...(result.warnings !== undefined && { warnings: result.warnings }),
  };
}

test("import and construction register nothing and a narrow film request installs only film", () => {
  const { services, installed } = countInstalls(productionServices);
  const session = createSession({}, services);
  try {
    assert.deepEqual(installed, []);
    assert.equal(session.database.store.queries.size, 0);
    const view = session.open("");
    assert.ok(view.film.clock.rate(24).success);
    assert.deepEqual(installed, ["film"]);
    const names = [...session.database.store.queries.keys()];
    assert.ok(names.length > 0 && names.every((name) => name.startsWith("film.")));
    assert.ok(view.film.clock.rate(24).success);
    assert.ok(session.open("other").film.clock.rate(30).success);
    assert.deepEqual(installed, ["film"]);
  } finally {
    session.database.close();
  }
});

test.each([1, 8, 16])("snapshots %i generators once and keeps narrow requests off their fields", (count) => {
  const observed = Array.from({ length: count }, (_, i) => observedGenerator(
    "v" + i,
    { ["kind-" + i]: ["restExtent"] },
    { rows: { ["kind-" + i]: { crops: { nameField: "label" } } } },
  ));
  const { services, installed } = countInstalls(productionServices);
  const session = createSession({ generators: observed.map((one) => one.generator) }, services);
  try {
    for (const one of observed) {
      assert.deepEqual(one.reads, SNAPSHOT_READS);
      assert.equal(one.probes.filter((probe) => probe === "products:ownKeys").length, 1);
      assert.equal(one.probes.filter((probe) => probe.startsWith("products:get:")).length, 1);
      assert.deepEqual(one.calls, { install: 0, product: 0 });
    }
    assert.deepEqual(installed, []);
    assert.equal(session.database.store.queries.size, 0);
    assert.ok(session.database.submit("", [box()]).success);
    assert.ok(session.database.submit("other", [box()]).success);
    assert.deepEqual(installed, []);
    for (const one of observed) {
      assert.deepEqual(one.reads, SNAPSHOT_READS);
      assert.deepEqual(one.calls, { install: 0, product: 0 });
    }
    const { kinds } = session.database.snapshot("")!;
    assert.deepEqual(
      [...kinds.keys()].slice(0, count),
      Array.from({ length: count }, (_, i) => "kind-" + i),
    );
    assert.equal(kinds.size, DECLARATION_KINDS.size + count);
    const view = session.open("");
    const extent = view.model.product("box", { type: "restExtent" });
    assert.ok(extent.success);
    assert.deepEqual(installed, ["model"]);
    for (const one of observed) {
      assert.deepEqual(one.reads, SNAPSHOT_READS);
      assert.deepEqual(one.calls, { install: 0, product: 0 });
    }
    const queryCount = session.database.store.queries.size;
    assert.ok(queryCount > 0);
    assert.ok(session.open("other").model.product("box", { type: "restExtent" }).success);
    assert.equal(session.database.store.queries.size, queryCount);
    assert.deepEqual(installed, ["model"]);
  } finally {
    session.database.close();
  }
});

test("repeated generator sources are snapshotted per occurrence and duplicate names fail in both orders", () => {
  const one = observedGenerator("dup", { orchard: ["restExtent"] }, { rows: { orchard: {} } });
  const session = createSession({ generators: [one.generator, one.generator] }, productionServices);
  try {
    assert.deepEqual(one.reads, {
      version: 2, products: 2, rows: 2, durability: 2, staging: 2, archives: 2, install: 2,
    });
    assert.equal(one.probes.filter((probe) => probe === "products:ownKeys").length, 2);
    assert.ok(session.database.submit("", [box()]).success);
    const { kinds } = session.database.snapshot("")!;
    assert.ok(kinds.has("orchard"));
    assert.throws(() => (kinds.get("orchard") as IRegisteredKind | undefined)?.bind?.(undefined as never),
      /Two model providers name "orchard"\./u);
  } finally {
    session.database.close();
  }
  for (const order of [["a", "b"], ["b", "a"]] as const) {
    const generators = order.map((version) => observedGenerator(version, { orchard: ["rig"] }));
    const { services, installed } = countInstalls(productionServices);
    const conflicting = createSession({ generators: generators.map((one) => one.generator) }, services);
    try {
      assert.ok(conflicting.database.submit("", [box()]).success);
      const view = conflicting.open("");
      for (const family of ["model", "staging"] as const)
        assert.throws(() => view[family], /Two model providers name "orchard"\./u);
      assert.deepEqual(installed, ["model", "staging"]);
      assert.ok(generators.every((one) => one.calls.install === 0));
    } finally {
      conflicting.database.close();
    }
  }
});

test("sessionKinds enumerates private products once and preserves order, extensions and conflicts", () => {
  const probes: string[] = [];
  const wrap = <T extends object>(label: string, target: T): T =>
    new Proxy(target, {
      ownKeys(inner) {
        probes.push(label + ":ownKeys");
        return Reflect.ownKeys(inner);
      },
      getOwnPropertyDescriptor(inner, key) {
        probes.push(label + ":descriptor");
        return Reflect.getOwnPropertyDescriptor(inner, key);
      },
      get(inner, key, receiver) {
        if (typeof key === "string") probes.push(label + ":get:" + key);
        return Reflect.get(inner, key, receiver);
      },
    });
  const products = wrap("products", { orchard: ["restExtent"], meadow: [] });
  const staging = wrap("staging", { orchard: { requiresDrawn: false } });
  const kinds = sessionKinds([{
    products, staging, rows: { orchard: { crops: { nameField: "label" } } }, durability: { orchard: 2 },
  } as unknown as IAutoMovieCompilerGenerator]);
  assert.equal(probes.filter((probe) => probe === "products:ownKeys").length, 1);
  assert.equal(probes.filter((probe) => probe.startsWith("products:get:")).length, 2);
  assert.equal(probes.filter((probe) => probe === "staging:ownKeys").length, 0);
  assert.equal(probes.filter((probe) => probe === "staging:get:orchard").length, 1);
  assert.deepEqual([...kinds.keys()].slice(0, 2), ["orchard", "meadow"]);
  assert.equal(kinds.size, DECLARATION_KINDS.size + 2);
  assert.equal(kinds.get("orchard")?.durability, 2);
  assert.equal(kinds.get("meadow")?.durability, undefined);
  const extension = sessionKinds([{
    products: { model: ["restExtent"] },
  } as unknown as IAutoMovieCompilerGenerator]);
  assert.equal(extension.get("model"), DECLARATION_KINDS.get("model"));
  const duplicate = sessionKinds([
    { products: { orchard: [] } },
    { products: { orchard: [] } },
  ] as unknown as IAutoMovieCompilerGenerator[]);
  assert.throws(() => duplicate.get("orchard")!.bind?.(undefined as never),
    /Two model providers name "orchard"\./u);
  const session = createSession({
    generators: [{
      products: { orchard: ["restExtent"], meadow: [] } as never,
      rows: { orchard: { crops: { nameField: "label" } } },
      durability: { orchard: 2 },
      install() { throw new Error("Unused generator installation"); },
    }],
  }, productionServices);
  try {
    assert.ok(session.database.submit("", [box()]).success);
    const publicKinds = session.database.snapshot("")!.kinds;
    assert.deepEqual([...publicKinds.keys()].slice(0, 2), ["orchard", "meadow"]);
    assert.equal(publicKinds.size, kinds.size);
  } finally {
    session.database.close();
  }
});

test("an invalid generator declaration reports its location and keeps the generator uninstalled", () => {
  const observed = observedGenerator("pub", { orchard: ["restExtent"] }, { rows: { orchard: {} } });
  using compiler = new AutoMovieCompiler({ generators: [observed.generator] });
  const invalid = { type: "orchard", id: "plums", crops: Symbol("bad") } as unknown as IAutoMovieHumanInput;
  const result = compiler.add(invalid);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind, segments, path }) => [kind, segments, path]), [
    ["unsupported", ["add", 0, "crops"], "$.add[0].crops"],
  ]);
  using fresh = new AutoMovieCompiler({ generators: [observedGenerator("pub", { orchard: ["restExtent"] }, { rows: { orchard: {} } }).generator] });
  assert.deepEqual(result, fresh.add({ type: "orchard", id: "plums", crops: Symbol("bad") } as unknown as IAutoMovieHumanInput));
  assert.equal(observed.calls.install, 0);
  const orchard = { type: "orchard", id: "plums" } as unknown as IAutoMovieHumanInput;
  assert.ok(compiler.add(orchard).success);
  assert.equal(observed.calls.install, 0);
  const product = compiler.model.product(orchard, { type: "restExtent" });
  assert.ok(product.success);
  assert.equal(observed.calls.install, 1);
});

test("public compiler snapshots generators once and stateless operations leave them untouched", () => {
  const observed = observedGenerator("pub", { orchard: ["restExtent"] }, { rows: { orchard: {} } });
  using compiler = new AutoMovieCompiler({ generators: [observed.generator] });
  assert.deepEqual(observed.reads, SNAPSHOT_READS);
  const film = AutoMovieCompiler.statelessFilm();
  const motion = AutoMovieCompiler.statelessMotion();
  assert.ok(film.clock.rate(24).success);
  assert.equal(motion.audit.inspection.continuity({
    kind: "step", path: "p", boundary: "unavailable",
  }).success, false);
  assert.deepEqual(observed.reads, SNAPSHOT_READS);
  assert.ok(compiler.add(box()).success);
  const extent = compiler.model.product("box", { type: "restExtent" });
  assert.ok(extent.success);
  assert.deepEqual(observed.reads, SNAPSHOT_READS);
  assert.equal(observed.calls.install, 0);
  const orchard = { type: "orchard", id: "plums" } as unknown as IAutoMovieHumanInput;
  assert.ok(compiler.add(orchard).success);
  const product = compiler.model.product(orchard, { type: "restExtent" });
  assert.ok(product.success);
  assert.equal(observed.calls.install, 1);
  assert.equal(observed.calls.product, 1);
  assert.deepEqual(compiler.model.product(orchard, { type: "restExtent" }), product);
  assert.equal(observed.calls.install, 1);
  assert.equal(observed.calls.product, 2);
  assert.deepEqual(observed.reads, SNAPSHOT_READS);
});


test("the baseline key array and the own-property loop have equal order with added descriptor probes", () => {
  const measure = (candidate: boolean) => {
    const probes = { ownKeys: 0, descriptor: 0, get: 0 };
    let keyArrays = 0;
    const target = { orchard: ["restExtent"], meadow: [] };
    const observed = new Proxy(target, {
      ownKeys(inner) {
        ++probes.ownKeys;
        return Reflect.ownKeys(inner);
      },
      getOwnPropertyDescriptor(inner, key) {
        ++probes.descriptor;
        return Reflect.getOwnPropertyDescriptor(inner, key);
      },
      get(inner, key, receiver) {
        if (typeof key === "string") ++probes.get;
        return Reflect.get(inner, key, receiver);
      },
    });
    const seen: string[] = [];
    if (!candidate) {
      ++keyArrays;
      for (const name of Object.keys(observed)) seen.push(name);
    } else {
      for (const name in observed) if (Object.hasOwn(observed, name)) seen.push(name);
    }
    return { seen, probes, keyArrays };
  };
  const baseline = measure(false);
  const candidate = measure(true);
  assert.deepEqual(baseline.seen, ["orchard", "meadow"]);
  assert.deepEqual(candidate.seen, baseline.seen);
  assert.deepEqual(candidate.probes.ownKeys, baseline.probes.ownKeys);
  assert.deepEqual(candidate.probes.get, baseline.probes.get);
  assert.equal(baseline.keyArrays, 1);
  assert.equal(candidate.keyArrays, 0);
  assert.ok(candidate.probes.descriptor > baseline.probes.descriptor,
    `${candidate.probes.descriptor} vs ${baseline.probes.descriptor}`);
  const kinds = sessionKinds([{
    products: { orchard: ["restExtent"], meadow: [] } as never,
    rows: { orchard: {} },
  } as unknown as IAutoMovieCompilerGenerator]);
  assert.deepEqual([...kinds.keys()].slice(0, 2), baseline.seen);
  assert.equal(kinds.size, DECLARATION_KINDS.size + 2);
});

test("a film request with populated generators registers the same narrow families and answers as zero generators", () => {
  const observed = Array.from({ length: 8 }, (_, i) => observedGenerator(
    "v" + i,
    { ["kind-" + i]: ["restExtent"] },
    { rows: { ["kind-" + i]: {} } },
  ));
  const { services, installed } = countInstalls(productionServices);
  let providerPasses = 0;
  const wrappedServices: IServices = {
    ...services,
    model(registry, host) {
      ++providerPasses;
      const providers = host.providers();
      assert.ok(providers.length >= observed.length);
      return services.model(registry, host);
    },
  };
  const zero = countInstalls(productionServices);
  const generated = createSession({ generators: observed.map((one) => one.generator) }, wrappedServices);
  const control = createSession({}, zero.services);
  try {
    assert.ok(generated.database.submit("", [stillFilm(100, 0)]).success);
    assert.ok(control.database.submit("", [stillFilm(100, 0)]).success);
    assert.deepEqual(installed, []);
    assert.deepEqual(zero.installed, []);
    assert.equal(generated.database.store.queries.size, 0);
    assert.equal(control.database.store.queries.size, 0);
    for (const one of observed) {
      assert.deepEqual(one.reads, SNAPSHOT_READS);
      assert.deepEqual(one.calls, { install: 0, product: 0 });
    }
    const read = (session: ReturnType<typeof createSession>) => {
      const prepared = session.open("").film.prepare("film");
      assert.ok(prepared.success && prepared.value !== null);
      return prepared.value.frame(10);
    };
    const generatedFrame = read(generated);
    const controlFrame = read(control);
    assert.ok(generatedFrame.success);
    assert.deepEqual(generatedFrame, controlFrame);
    assert.deepEqual(findingsOf(generatedFrame), findingsOf(controlFrame));
    assert.deepEqual(installed, zero.installed);
    const generatedQueries = [...generated.database.store.queries.keys()].sort();
    const controlQueries = [...control.database.store.queries.keys()].sort();
    assert.deepEqual(generatedQueries, controlQueries);
    assert.ok(generatedQueries.length > 0);
    assert.ok(providerPasses <= 1);
    const repeatQueries = generated.database.store.queries.size;
    const repeatFrame = read(generated);
    assert.deepEqual(repeatFrame, generatedFrame);
    assert.equal(generated.database.store.queries.size, repeatQueries);
    assert.deepEqual(installed, zero.installed);
    assert.ok(providerPasses <= 1);
    assert.ok(generated.database.submit("other", [stillFilm(100, 0)]).success);
    const otherFrame = read(generated);
    assert.deepEqual(otherFrame, generatedFrame);
    assert.equal(generated.database.store.queries.size, repeatQueries);
    assert.deepEqual(installed, zero.installed);
    for (const one of observed) {
      assert.deepEqual(one.reads, SNAPSHOT_READS);
      assert.deepEqual(one.calls, { install: 0, product: 0 });
    }
  } finally {
    generated.database.close();
    control.database.close();
  }
});
