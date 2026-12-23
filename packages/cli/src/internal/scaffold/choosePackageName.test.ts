import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import { choosePackageName } from "./choosePackageName";

test("prefers the typed name, then the installed one, then the folder's", (): void => {
  withFilm((film: string): void => {
    assert.equal(choosePackageName(film, undefined), "my-film");
    fs.writeFileSync(path.join(film, "package.json"), `{"name":"kept-film"}`);
    assert.equal(choosePackageName(film, undefined), "kept-film");
    assert.equal(choosePackageName(film, "typed"), "typed");
    fs.writeFileSync(path.join(film, "package.json"), `{"private":true}`);
    assert.equal(choosePackageName(film, undefined), "my-film");
  });
});

test("refuses a typed name npm refuses or another member holds", (): void => {
  withFilm((film: string): void => {
    assert.throws((): string => choosePackageName(film, "My Film"), /npm refuses/u);
    assert.throws(
      (): string => choosePackageName(film, "rain", new Set(["rain"])),
      /already named "rain"/u,
    );
  });
});

test("names the package.json it cannot read", (): void => {
  withFilm((film: string): void => {
    const file: string = path.join(film, "package.json");
    fs.writeFileSync(file, "{ name:");
    assert.throws((): string => choosePackageName(film, undefined), {
      message: `${file} is not JSON`,
    });
  });
});

/** Run with an empty folder named `My Film` and remove it afterwards. */
function withFilm(task: (film: string) => void): void {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-name-"));
  try {
    const film: string = path.join(root, "My Film");
    fs.mkdirSync(film);
    task(film);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}
