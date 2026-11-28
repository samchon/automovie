// Packed-package check of `@automovie/motions` (#4159): the published root,
// not the workspace source, must serve its canonical owners to both module
// systems and keep displaced paths closed.
//
//   node experimental/motions-sdk/run.mjs [--keep]
//
// The checkout must be installed and built (`pnpm install`, `pnpm run build`),
// because the published packages ship `lib/`. The run then:
//
// 1. packs `@automovie/motions`, the `@automovie/human` the fixture prepares its
//    body with, and every workspace package either depends on at runtime, into
//    one tarball directory;
// 2. installs them into a temporary consumer outside the checkout, with pnpm
//    `overrides` binding each package, direct or transitive, to its tarball,
//    and checks the lockfile names every tarball;
// 3. type-checks the CommonJS and ESM consumers (`consumer.cts`,
//    `consumer.mts`) with the checkout's TypeScript and confirms that every
//    `@automovie/*` declaration it reads comes from the installed packages;
// 4. compiles and runs both consumers: each resolves the root to the installed
//    `lib/index.js`, uses the canonical owners and calls, finds no retired root
//    spelling, and sees `ERR_PACKAGE_PATH_NOT_EXPORTED` for the workspace-only
//    subpaths;
// 5. extracts the baseline, master `7c7029e77` (the master baseline after
//    #4264 that the issue names; published 0.4.3 predates its prefixed
//    owners), with `git archive`, installs and builds the same packages there,
//    packs them and installs them into a second consumer the same way;
// 6. performs the same fixture takes (`takes.mjs`) on both installs, the
//    baseline also saving one as a saved take: its JSON composition,
//    placements and sampled tracks;
// 7. compares action timing and identifiers, contact windows and events,
//    every bone's sampled world frame and each refusal, then plays the
//    baseline's saved take on the candidate against the tracks it saved.
//    Every difference is printed and written to `compare-report.json`.
//
// A motion take saved by the template (`openMotionTake`) pins the exact
// installed package versions and lockfile in its provenance and refuses to
// reopen on another install by design, so the cross-version playback here is
// the saved composition and tracks the take is built from.
//
// The baseline commit must be in the clone (`fetch-depth: 0` in CI).
//
// A failed pack or install stops the run; every later check runs even when an
// earlier one fails, so one run reports every failure. The work directory,
// under the system temporary directory, is removed after a passing run and
// kept after a failing one, or always with `--keep`.
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const FIXTURE = import.meta.dirname;
const keep = process.argv.includes("--keep");

/** The master baseline after #4264 that #4159 compares against. */
const BASELINE = "7c7029e77";

/**
 * Agreement bounds of the comparison: a refactor that keeps the algorithms
 * moves a timing or a bone frame by rounding only, far below these.
 */
const TOLERANCE = {
  /** Action starts, ends, events and contact windows, film seconds. */
  seconds: 1e-6,
  /** Bone world positions, metres. */
  metres: 1e-5,
  /** Bone world rotations, radians of their relative turn. */
  radians: 1e-5,
};

const work = fs.realpathSync.native(
  fs.mkdtempSync(path.join(os.tmpdir(), "automovie-motions-sdk-")),
);
const results = [];

/** Run one command and record its expected exit and any output assertions. */
const run = (label, command, args, cwd, options = {}) => {
  const line = [command, ...args]
    .map((part) => (/\s/.test(part) ? `"${part}"` : part))
    .join(" ");
  console.log(`\n=== ${label}\n$ ${line}\n  (in ${cwd})`);
  // PowerShell resolves Windows command shims without relying on cmd syntax.
  const windowsInvocation =
    "& " +
    [command, ...args]
      .map((part) => `'${part.replaceAll("'", "''")}'`)
      .join(" ") +
    "; exit $LASTEXITCODE";
  const result =
    process.platform === "win32"
      ? spawnSync(
          "powershell.exe",
          ["-NoProfile", "-Command", windowsInvocation],
          {
            cwd,
            stdio: options.read ? ["ignore", "pipe", "inherit"] : "inherit",
            encoding: "utf8",
          },
        )
      : spawnSync(command, args, {
          cwd,
          stdio: options.read ? ["ignore", "pipe", "inherit"] : "inherit",
          encoding: "utf8",
        });
  let ok = result.status === (options.status ?? 0);
  if (options.read && ok)
    try {
      options.read(result.stdout);
    } catch (error) {
      console.error(error);
      ok = false;
    }
  if (!ok && result.stdout) console.error(result.stdout);
  results.push({ label, ok });
  return ok;
};

/** Print every recorded result, clean up, and exit with the verdict. */
const finish = () => {
  const failed = results.filter((entry) => !entry.ok);
  console.log(
    `\n=== motions-sdk: ${results.length - failed.length}/${results.length} passed`,
  );
  for (const entry of results)
    console.log(`  ${entry.ok ? "pass" : "FAIL"}  ${entry.label}`);
  if (failed.length === 0 && !keep)
    fs.rmSync(work, { recursive: true, force: true });
  else console.log(`\nwork directory kept: ${work}`);
  process.exit(failed.length === 0 ? 0 : 1);
};

/** A path with forward slashes, as pnpm `file:` specifiers take it. */
const portable = (file) => file.split(path.sep).join("/");

/**
 * Pack motions, the fixture's body builder and their workspace closure from a
 * source tree into one tarball directory.
 */
const packClosure = (root, destination, side) => {
  const folders = new Map();
  for (const directory of fs.readdirSync(path.join(root, "packages"))) {
    const manifestFile = path.join(root, "packages", directory, "package.json");
    if (!fs.existsSync(manifestFile)) continue;
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    folders.set(manifest.name, path.dirname(manifestFile));
  }
  const closure = new Set();
  const visit = (name) => {
    if (closure.has(name)) return;
    const folder = folders.get(name);
    if (folder === undefined) throw new Error(`No ${side} package ${name}`);
    closure.add(name);
    const manifest = JSON.parse(
      fs.readFileSync(path.join(folder, "package.json"), "utf8"),
    );
    for (const [dependency, spec] of Object.entries(manifest.dependencies ?? {}))
      if (String(spec).startsWith("workspace:")) visit(dependency);
  };
  visit("@automovie/motions");
  visit("@automovie/human");

  fs.mkdirSync(destination);
  const packed = {};
  for (const name of closure) {
    const folder = folders.get(name);
    const manifest = JSON.parse(
      fs.readFileSync(path.join(folder, "package.json"), "utf8"),
    );
    if (!fs.existsSync(path.join(folder, "lib"))) {
      console.error(`${side} ${name} has no lib/; build it first.`);
      process.exit(2);
    }
    if (
      !run(
        `pack ${side} ${name}`,
        "pnpm",
        ["pack", "--pack-destination", destination],
        folder,
      )
    )
      finish();
    const file = path.join(
      destination,
      `${name.replace(/^@/, "").replace("/", "-")}-${manifest.version}.tgz`,
    );
    if (!fs.existsSync(file)) {
      console.error(`pnpm pack did not write ${file}`);
      process.exit(1);
    }
    packed[name] = file;
  }
  return packed;
};

// The checkout's own compiler and Node types, at their installed versions.
const requireFromMotions = createRequire(
  path.join(ROOT, "packages", "motions", "package.json"),
);
const installed = (name) =>
  JSON.parse(
    fs.readFileSync(requireFromMotions.resolve(`${name}/package.json`), "utf8"),
  ).version;

/**
 * Install a tarball set into a consumer outside the checkout, every package,
 * direct or transitive, bound to its tarball.
 */
const installConsumer = (consumer, packed, side) => {
  fs.mkdirSync(consumer);
  for (const file of ["consumer.cts", "consumer.mts", "tsconfig.json", "takes.mjs"])
    fs.copyFileSync(path.join(FIXTURE, file), path.join(consumer, file));
  fs.writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify(
      {
        name: `automovie-motions-sdk-${side}`,
        private: true,
        type: "commonjs",
        dependencies: {
          "@automovie/human": `file:${portable(packed["@automovie/human"])}`,
          "@automovie/interface": `file:${portable(packed["@automovie/interface"])}`,
          "@automovie/motions": `file:${portable(packed["@automovie/motions"])}`,
        },
        devDependencies: {
          "@types/node": installed("@types/node"),
          typescript: installed("typescript"),
        },
      },
      null,
      2,
    ),
  );
  fs.writeFileSync(
    path.join(consumer, "pnpm-workspace.yaml"),
    [
      `# motions-sdk: resolve the AutoMovie packages to the ${side} tarballs.`,
      "overrides:",
      ...Object.entries(packed).map(
        ([name, file]) => `  "${name}": "file:${portable(file)}"`,
      ),
      "",
    ].join("\n"),
  );
  if (
    !run(
      `pnpm install (${side})`,
      "pnpm",
      ["install", "--no-frozen-lockfile"],
      consumer,
    )
  )
    finish();
  const lockfile = fs.readFileSync(
    path.join(consumer, "pnpm-lock.yaml"),
    "utf8",
  );
  const missing = Object.values(packed)
    .map((file) => path.basename(file))
    .filter((name) => !lockfile.includes(name));
  const label = `${side} lockfile resolves every package to a local tarball`;
  console.log(
    `\n=== ${label}\n` +
      (missing.length === 0 ? "  all present" : `  missing: ${missing.join(", ")}`),
  );
  results.push({ label, ok: missing.length === 0 });
};

// 1. Pack the candidate: this checkout.
const packed = packClosure(ROOT, path.join(work, "tarballs"), "candidate");

// 2. Install the tarballs into a consumer outside the checkout.
const consumer = path.join(work, "consumer");
installConsumer(consumer, packed, "candidate");

// 3. Type-check both consumers against the installed declarations.
run(
  "pnpm exec tsc --noEmit -p tsconfig.json",
  "pnpm",
  ["exec", "tsc", "--noEmit", "-p", "tsconfig.json"],
  consumer,
);
run(
  "declarations come from the installed packages",
  "pnpm",
  ["exec", "tsc", "--noEmit", "--listFiles", "-p", "tsconfig.json"],
  consumer,
  {
    read: (stdout) => {
      const files = stdout
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line !== "");
      const own = files.filter((file) => /[\\/]@automovie[\\/]/.test(file));
      const checkout = portable(ROOT);
      const outside = own.filter(
        (file) =>
          portable(file).startsWith(checkout) ||
          !/[\\/]node_modules[\\/]@automovie[\\/][^\\/]+[\\/]lib[\\/]/.test(file),
      );
      if (
        !own.some((file) =>
          /[\\/]node_modules[\\/]@automovie[\\/]motions[\\/]lib[\\/]index\.d\.ts$/.test(
            file,
          ),
        )
      )
        throw new Error("The consumer did not read the installed motions root");
      if (outside.length !== 0)
        throw new Error(
          `Declarations outside the installed lib/: ${outside.join(", ")}`,
        );
    },
  },
);

// One stored body both installs prepare, so a difference is the SDK's alone.
const body = path.join(work, "body.json");
fs.writeFileSync(
  body,
  JSON.stringify(
    JSON.parse(
      fs.readFileSync(
        path.join(
          ROOT,
          "test",
          "src",
          "features",
          "internal",
          "MOTION_HUMAN_PEOPLE.json",
        ),
        "utf8",
      ),
    )["m-average"],
  ),
);

// 4. Compile and run each module system's consumer on the installed runtime.
if (
  run(
    "pnpm exec tsc -p tsconfig.json",
    "pnpm",
    ["exec", "tsc", "-p", "tsconfig.json"],
    consumer,
  )
) {
  run(
    "CommonJS consumer",
    process.execPath,
    [path.join("out", "consumer.cjs"), body],
    consumer,
  );
  run(
    "ESM consumer",
    process.execPath,
    [path.join("out", "consumer.mjs")],
    consumer,
  );
}

// 5. Build, pack and install the baseline from its own commit.
const baselineSource = path.join(work, "baseline-source");
fs.mkdirSync(baselineSource);
const archive = path.join(work, "baseline.tar");
const extracted =
  run(
    `baseline ${BASELINE} is in the clone`,
    "git",
    ["cat-file", "-e", `${BASELINE}^{commit}`],
    ROOT,
  ) &&
  run(
    `git archive ${BASELINE}`,
    "git",
    ["archive", "--format=tar", "-o", archive, BASELINE],
    ROOT,
  ) &&
  run("extract the baseline", "tar", ["-xf", archive, "-C", baselineSource], work);
const baseline = path.join(work, "baseline");
const built =
  extracted &&
  run(
    "pnpm install (baseline source)",
    "pnpm",
    ["install", "--frozen-lockfile"],
    baselineSource,
  ) &&
  run(
    "pnpm run build (baseline motions, human and their dependencies)",
    "pnpm",
    [
      "--filter",
      "@automovie/motions...",
      "--filter",
      "@automovie/human...",
      "run",
      "build",
    ],
    baselineSource,
  );
if (built)
  installConsumer(
    baseline,
    packClosure(baselineSource, path.join(work, "baseline-tarballs"), "baseline"),
    "baseline",
  );

// 6. Perform the fixture takes on both installs; the baseline saves one.
const saved = path.join(work, "saved-take.json");
const baselineTakes = path.join(work, "takes-baseline.json");
const candidateTakes = path.join(work, "takes-candidate.json");
const performedBaseline =
  built &&
  run(
    "baseline fixture takes",
    process.execPath,
    ["takes.mjs", body, baselineTakes, "--save", saved],
    baseline,
  );
const performedCandidate = run(
  "candidate fixture takes",
  process.execPath,
  [
    "takes.mjs",
    body,
    candidateTakes,
    ...(performedBaseline ? ["--play", saved] : []),
  ],
  consumer,
);

// 7. Compare the two installs and play the baseline's saved take.
/** One comparison's differences, printed and kept for the report. */
const report = {};
const compare = (label, collect) => {
  const differences = [];
  try {
    collect(differences);
  } catch (error) {
    differences.push(`comparison failed: ${error?.stack ?? error}`);
  }
  report[label] = differences;
  console.log(
    `\n=== ${label}\n` +
      (differences.length === 0
        ? "  no difference"
        : differences.map((line) => `  ${line}`).join("\n")),
  );
  results.push({ label, ok: differences.length === 0 });
};

/** The larger relative turn between two unit quaternions, radians. */
const turn = (a, b) => {
  const dot = Math.abs(a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6]);
  return 2 * Math.acos(Math.min(1, dot));
};

/** Differences between two timelines of one take, by performer. */
const compareTimeline = (differences, where, expected, actual) => {
  for (const subject of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
    const from = expected[subject] ?? [];
    const to = actual[subject] ?? [];
    const ids = (list) => list.map((segment) => `${segment.id}:${segment.name}`);
    if (JSON.stringify(ids(from)) !== JSON.stringify(ids(to))) {
      differences.push(
        `${where} ${subject} actions ${JSON.stringify(ids(from))} became ${JSON.stringify(ids(to))}`,
      );
      continue;
    }
    from.forEach((segment, index) => {
      const other = to[index];
      const at = `${where} ${subject} ${segment.id}`;
      for (const key of ["start", "end"])
        if (Math.abs(segment[key] - other[key]) > TOLERANCE.seconds)
          differences.push(`${at} ${key} ${segment[key]} became ${other[key]}`);
      const events = (list) => list.map((event) => event.name);
      if (JSON.stringify(events(segment.events)) !== JSON.stringify(events(other.events)))
        differences.push(
          `${at} events ${JSON.stringify(events(segment.events))} became ${JSON.stringify(events(other.events))}`,
        );
      else
        segment.events.forEach((event, k) => {
          const moved = Math.abs(event.seconds - other.events[k].seconds);
          if (moved > TOLERANCE.seconds)
            differences.push(`${at} event ${event.name} moved ${moved} s`);
        });
      const contacts = (list) =>
        list.map((contact) => `${contact.part}/${contact.kind}/${contact.support}`);
      if (JSON.stringify(contacts(segment.contacts)) !== JSON.stringify(contacts(other.contacts)))
        differences.push(
          `${at} contacts ${JSON.stringify(contacts(segment.contacts))} became ${JSON.stringify(contacts(other.contacts))}`,
        );
      else
        segment.contacts.forEach((contact, k) => {
          for (const key of ["from", "to"]) {
            const moved = Math.abs(contact[key] - other.contacts[k][key]);
            if (moved > TOLERANCE.seconds)
              differences.push(
                `${at} contact ${contact.part}/${contact.kind} ${key} moved ${moved} s`,
              );
          }
        });
    });
  }
};

/** Differences between two sampled tracks of one take, worst per bone. */
const compareTracks = (differences, where, expected, actual) => {
  if (JSON.stringify(expected.times) !== JSON.stringify(actual.times)) {
    differences.push(
      `${where} samples ${expected.times.length} over ${expected.times.at(-1)} s became ${actual.times.length} over ${actual.times.at(-1)} s`,
    );
    return;
  }
  for (const subject of Object.keys(expected.bones)) {
    const worst = new Map();
    expected.bones[subject].forEach((frame, k) => {
      const other = actual.bones[subject]?.[k] ?? {};
      for (const [bone, a] of Object.entries(frame)) {
        const b = other[bone];
        if (b === undefined) {
          worst.set(bone, { missing: true, seconds: expected.times[k] });
          continue;
        }
        const metres = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        const radians = turn(a, b);
        const was = worst.get(bone) ?? { metres: 0, radians: 0 };
        if (metres > (was.metres ?? 0) || radians > (was.radians ?? 0))
          worst.set(bone, {
            metres: Math.max(metres, was.metres ?? 0),
            radians: Math.max(radians, was.radians ?? 0),
            seconds: expected.times[k],
          });
      }
    });
    for (const [bone, deviation] of worst)
      if (deviation.missing)
        differences.push(`${where} ${subject} ${bone} missing at ${deviation.seconds} s`);
      else if (
        deviation.metres > TOLERANCE.metres ||
        deviation.radians > TOLERANCE.radians
      )
        differences.push(
          `${where} ${subject} ${bone} off by ${deviation.metres.toExponential(3)} m and ${deviation.radians.toExponential(3)} rad, worst near ${deviation.seconds} s`,
        );
  }
};

if (performedBaseline && performedCandidate) {
  const before = JSON.parse(fs.readFileSync(baselineTakes, "utf8"));
  const after = JSON.parse(fs.readFileSync(candidateTakes, "utf8"));
  const performed = (differences, id) => {
    const a = before.takes[id];
    const b = after.takes[id];
    if (a?.error !== undefined || b?.error !== undefined || b === undefined) {
      differences.push(
        `${id} baseline ${a?.error ?? "performed"}; candidate ${b?.error ?? (b === undefined ? "absent" : "performed")}`,
      );
      return undefined;
    }
    return [a, b];
  };
  compare("timing, identifiers and contacts match the baseline", (differences) => {
    for (const id of Object.keys(before.takes)) {
      const pair = performed(differences, id);
      if (pair === undefined) continue;
      if (Math.abs(pair[0].duration - pair[1].duration) > TOLERANCE.seconds)
        differences.push(`${id} duration ${pair[0].duration} became ${pair[1].duration}`);
      compareTimeline(differences, id, pair[0].timeline, pair[1].timeline);
    }
  });
  compare(
    `sampled bone frames match the baseline (${TOLERANCE.metres} m, ${TOLERANCE.radians} rad)`,
    (differences) => {
      for (const id of Object.keys(before.takes)) {
        const pair = performed([], id);
        if (pair !== undefined)
          compareTracks(differences, id, pair[0].tracks, pair[1].tracks);
      }
    },
  );
  // A refusal must stay a refusal of the same class, kind and axis; a changed
  // message is reported beside the verdict without failing it.
  const wording = [];
  compare("refusals match the baseline", (differences) => {
    for (const id of Object.keys(before.refusals)) {
      const a = before.refusals[id];
      const b = after.refusals[id];
      if (a === null || b === null || b === undefined) {
        differences.push(
          `${id} baseline ${a === null ? "performed" : "refused"}; candidate ${b === null ? "performed" : b === undefined ? "absent" : "refused"}`,
        );
        continue;
      }
      for (const key of ["name", "kind", "axis"])
        if (a[key] !== b[key])
          differences.push(`${id} ${key} ${a[key]} became ${b[key]}`);
      if (a.message !== b.message)
        wording.push(`${id}: "${a.message}" became "${b.message}"`);
    }
  });
  report["refusal wording (reported, not gated)"] = wording;
  if (wording.length !== 0)
    console.log(
      `\n=== refusal wording (reported, not gated)\n` +
        wording.map((line) => `  ${line}`).join("\n"),
    );
  compare("the baseline's saved take plays on the candidate", (differences) => {
    const savedTake = JSON.parse(fs.readFileSync(saved, "utf8"));
    const playback = after.playback;
    if (playback === undefined || playback.error !== undefined) {
      differences.push(`playback ${playback?.error ?? "did not run"}`);
      return;
    }
    compareTimeline(differences, `saved ${savedTake.id}`, savedTake.timeline, playback.timeline);
    compareTracks(differences, `saved ${savedTake.id}`, savedTake.tracks, playback.tracks);
  });
}
fs.writeFileSync(
  path.join(work, "compare-report.json"),
  JSON.stringify(report, null, 2),
);
finish();
