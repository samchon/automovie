import type { IInspectCommandOptions } from "./IInspectCommandOptions";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readInspectHostOptions } from "./readInspectHostOptions";

test("Inspector admits both TCP port bounds and preserves its request keys", () => {
  for (const port of [1, 65_535])
    assert.deepEqual(
      readInspectHostOptions(
        new Map([
          ["at", "0.25"],
          ["module", "src/film.ts"],
          ["port", String(port)],
          ["subject", "opening"],
        ]),
      ),
      {
        module: "src/film.ts",
        port,
        props: null,
        request: new Map([
          ["at", "0.25"],
          ["subject", "opening"],
        ]),
      },
    );

  const first: IInspectCommandOptions = readInspectHostOptions(
    new Map([
      ["module", "src/film.ts"],
      ["props", "film.props.json"],
    ]),
  );
  assert.equal(first.props, "film.props.json");
  assert.equal(first.port, null);
});

void test("keeps explicitly owned host values out of the request and names refused options", () => {
  const admitted = readInspectHostOptions(
    new Map([
      ["module", "film.ts"],
      ["port", "5174"],
      ["props", "case.json"],
      ["views", "front;top"],
    ]),
  );
  assert.deepEqual(admitted, {
    module: "film.ts",
    port: 5174,
    props: "case.json",
    request: new Map([["views", "front;top"]]),
  });
  assert.throws(
    () => readInspectHostOptions(new Map([["at", "1"]])),
    /needs --module/,
  );
  for (const key of ["module", "port", "props"])
    assert.throws(
      () =>
        readInspectHostOptions(
          new Map([
            ["module", "film.ts"],
            [key, ""],
          ]),
        ),
      { message: `Inspect option --${key} needs a value` },
    );
  assert.throws(
    () =>
      readInspectHostOptions(
        new Map([
          ["module", "film.ts"],
          ["port", "abc"],
        ]),
      ),
    /Inspect --port "abc"/,
  );
});

test("Inspector refuses ports outside the inclusive integer bounds", () => {
  // Argv text that Number would read as a port is still not decimal digits.
  for (const port of [
    "0",
    "65536",
    "0.5",
    "1.5",
    "0x50",
    "8e1",
    " 80",
    "080",
    "-1",
  ])
    assert.throws(
      () =>
        readInspectHostOptions(
          new Map([
            ["module", "film.ts"],
            ["port", port],
          ]),
        ),
      /not a whole number from 1 to 65535/u,
    );
});
