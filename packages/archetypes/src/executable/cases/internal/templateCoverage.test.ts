import assert from "node:assert/strict";
import { test } from "vitest";

interface IRequest {
  readonly subject: string;
  readonly relations: readonly string[];
  readonly imports: readonly string[];
  readonly repeatedSizes: readonly string[];
  readonly meshes: readonly ("raw" | "supplied")[];
  readonly secondFilling: string | null;
  readonly engineEdits: readonly string[];
  readonly subjectOptions: readonly string[];
  readonly result: IResult | undefined;
}

type IResult =
  | { readonly type: "not run"; readonly reason: string }
  | { readonly type: "satisfied" }
  | { readonly type: "unsupported"; readonly law: string; readonly example: string };

function pending(subject: string, ...relations: string[]): IRequest {
  return {
    subject,
    relations,
    imports: [],
    repeatedSizes: [],
    meshes: [],
    secondFilling: null,
    engineEdits: [],
    subjectOptions: [],
    result: { type: "not run", reason: "The public templates have not been frozen." },
  };
}

const requests: readonly IRequest[] = [
  pending("Astronomical clock with a calendar disc", "nested rotors", "unequal gears"),
  pending("Hurdy-gurdy", "shell", "rotor", "key field", "driven string"),
  pending("Folding camp bed carried as a stick", "drive with several free members"),
  pending("Mangonel that throws its own arm stop", "frame", "chain arm", "released member"),
  pending("Outrigger canoe with a crab-claw sail", "shell", "stretched skin"),
  pending("Mantis with folding forelegs", "body plan", "drives"),
  pending("Weeping willow with a child's swing", "growth", "hung part"),
  pending("Vending machine that jams", "shell", "leaves", "drive", "bundle"),
];

function inspect(rows: readonly IRequest[]) {
  const errors: string[] = [];
  const totals = { attempted: 0, satisfied: 0, unsupported: 0, notRun: 0 };
  const names = new Set<string>();
  for (const row of rows) {
    const { subject, result } = row;
    const report = (reason: string): void => { errors.push(`${subject}: ${reason}`); };
    if (names.has(subject)) report("duplicate request");
    names.add(subject);
    for (const path of row.imports)
      if (path.split(/[\\/]/).includes("internal")) report(`private import ${path}`);
    for (const size of row.repeatedSizes) report(`repeated size ${size}`);
    for (const option of row.subjectOptions) report(`subject option ${option}`);
    if (result === undefined) report("missing result");
    else if (result.type === "not run") {
      if (!result.reason.trim()) report("missing reason");
      ++totals.notRun;
    } else {
      ++totals.attempted;
      if (result.type === "unsupported") {
        if (!result.law.trim()) report("missing law");
        if (!result.example.trim()) report("missing failing example");
        ++totals.unsupported;
      } else {
        if (!row.secondFilling?.trim()) report("missing second filling");
        if (row.engineEdits.length) report("requires an engine edit");
        ++totals.satisfied;
      }
    }
  }
  return { totals, errors };
}

test("reads each listed request once and keeps untried things separate", () => {
  for (const length of [4, 8]) {
    let visits: number = 0;
    const counted = requests.slice(0, length).map((row) => ({
      ...row,
      get result(): IResult | undefined { ++visits; return row.result; },
    }));
    assert.deepEqual(inspect(counted), {
      totals: { attempted: 0, satisfied: 0, unsupported: 0, notRun: length },
      errors: [],
    });
    assert.equal(visits, length);
    assert.equal(requests.length, 8);
  }
});

const example = requests[1]!;
test("reports a private import by request", () => {
  assert.deepEqual(inspect([{ ...example, imports: ["@automovie/archetypes/src/internal/rotor"] }]).errors,
    ["Hurdy-gurdy: private import @automovie/archetypes/src/internal/rotor"]);
});

test("reports a restated size of a filling", () => {
  assert.deepEqual(inspect([{ ...example, repeatedSizes: ["wheel.radius"] }]).errors,
    ["Hurdy-gurdy: repeated size wheel.radius"]);
});

test("distinguishes a refusal with a missing law from an absent result and a success", () => {
  const gap = { type: "unsupported", example: "drive a string from the wheel", law: "" } as const;
  assert.deepEqual(inspect([{ ...example, result: gap }]).errors, ["Hurdy-gurdy: missing law"]);
  assert.deepEqual(inspect([{ ...example, result: undefined }]).errors, ["Hurdy-gurdy: missing result"]);
  const success = { ...requests[0]!, secondFilling: "new disc", result: { type: "satisfied" } } as const;
  assert.deepEqual(inspect([{ ...example, result: { ...gap, law: "driven string" } }, success]), {
    totals: { attempted: 2, satisfied: 1, unsupported: 1, notRun: 0 },
    errors: [],
  });
  assert.deepEqual(inspect([{
    ...example, result: { type: "satisfied" }, subjectOptions: ["hurdyGurdy"], engineEdits: ["drive"],
  }]).errors, [
    "Hurdy-gurdy: subject option hurdyGurdy",
    "Hurdy-gurdy: missing second filling",
    "Hurdy-gurdy: requires an engine edit",
  ]);
});
