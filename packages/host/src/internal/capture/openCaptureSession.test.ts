import type { IOpenedCaptureHost } from "./IOpenedCaptureHost";
import type {
  AutoMovieRenderDrawSession,
  IAutoMovieRenderDrawPage,
} from "@automovie/render";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { describe, test, vi } from "vitest";

import type { AutoMovieHostCaptureSession } from "../../capture/AutoMovieHostCaptureSession";
import type { IAutoMovieHostChromium } from "../../capture/IAutoMovieHostChromium";
import { openCaptureSession } from "./openCaptureSession";

type Page = IAutoMovieRenderDrawPage & IAutoMovieHostChromium.IPageDiagnostics;

describe("openCaptureSession", () => {
  test("forwards browser warnings once without changing progress or admission", async () => {
    const events = new EventEmitter();
    const lines: string[][] = [];
    const warn = vi.spyOn(console, "warn").mockImplementation((...args: string[]) => {
      lines.push(["warning", ...args]);
    });
    const error = vi.spyOn(console, "error").mockImplementation((...args: string[]) => {
      lines.push(["error", ...args]);
    });
    const refusal = new Error("required input missing");
    let heard = 0;
    const fixture = createFixture(async (props): Promise<never> => {
      const leave = props.progress!(() => { ++heard; });
      for (const [level, text] of [
        ["warning", "left at joint[2]: limited"],
        ["info", "preparing scene"],
        ["error", "incomplete pose"],
        ["debug", "unused"],
        ["warning", "right at joint[2]: limited"],
      ] as const)
        events.emit("console", { type: () => level, text: () => text });
      leave();
      throw refusal;
    });
    fixture.page.on = events.on.bind(events);
    try {
      await assert.rejects(
        openCaptureSession(fixture.host, { subject: null, props: null }),
        (cause: unknown) => cause === refusal,
      );
      assert.equal(heard, 1);
      assert.equal(fixture.closed(), 1);
      assert.match(lines.at(-1)![1]!, /last reported "preparing scene"/u);
      assert.deepEqual(lines.slice(0, -1), [
        ["warning", "Draw page warning:", "left at joint[2]: limited"],
        ["error", "preparing scene"],
        ["error", "Draw page console:", "incomplete pose"],
        ["warning", "Draw page warning:", "right at joint[2]: limited"],
      ]);
    } finally {
      warn.mockRestore();
      error.mockRestore();
    }
  });

  test("closes a page when diagnostic registration fails before mounting", async () => {
    for (const at of ["crash", "pageerror", "console"]) {
      const fault = new Error(at);
      const fixture = createFixture((): never => assert.fail("unexpected mount"));
      fixture.page.on = (event: string): void => {
        if (event === at) throw fault;
      };
      await assert.rejects(
        openCaptureSession(fixture.host, { subject: null, props: null }),
        (error: unknown) => error === fault,
      );
      assert.equal(fixture.closed(), 1);
      assert.equal(fixture.opened.length, 0);
    }
  });

  test("reports the admission failure before a failed page close", async () => {
    const fault = new Error("admission");
    const cleanup = new Error("close");
    const fixture = createFixture(async (): Promise<never> => { throw fault; });
    let closes = 0;
    fixture.page.close = async (): Promise<never> => {
      ++closes;
      throw cleanup;
    };
    await assert.rejects(
      openCaptureSession(fixture.host, { subject: null, props: null }),
      (error: unknown) => {
        assert.ok(error instanceof AggregateError);
        assert.equal(error.cause, fault);
        assert.deepEqual(error.errors, [fault, cleanup]);
        return true;
      },
    );
    assert.equal(closes, 1);
  });

  test("exposes progress before mounting and forwards native beauty sampling", async (): Promise<void> => {
    const events: string[] = [];
    const fixture: IFixture = createFixture(
      async (props: AutoMovieRenderDrawSession.IOpenProps): Promise<never> => {
        events.push("open");
        assert.equal(props.props.supersample, 1);
        throw new Error("finished");
      },
    );
    fixture.page.exposeFunction = async (name: string): Promise<void> => {
      events.push(name);
    };
    await assert.rejects(
      openCaptureSession(
        { ...fixture.host, supersample: 1 },
        { subject: null, props: null },
      ),
      /finished/u,
    );
    assert.deepEqual(events, ["__automovieMotionProgress", "open"]);
  });

  test("opens the subject on a new page with the host's address, backend and budget", async () => {
    const fixture: IFixture = createFixture(async (): Promise<never> => {
      throw new Error("refused");
    });
    await assert.rejects(
      openCaptureSession(fixture.host, { subject: "s01", props: { take: 2 } }),
      /refused/u,
    );
    assert.equal(fixture.opened.length, 1);
    const opened: AutoMovieRenderDrawSession.IOpenProps = fixture.opened[0]!;
    assert.equal(opened.page, fixture.page);
    assert.equal(opened.url, "http://127.0.0.1:5173/index.html");
    assert.deepEqual(opened.props, { subject: "s01", props: { take: 2 } });
    assert.equal(opened.backend, "swiftshader");
    assert.equal(opened.timeout, 120_000);
    // Without an observer neither the host nor the session observes.
    assert.equal("observe" in opened, false);
  });

  test("closes the new page when the session refuses to open", async () => {
    const fixture: IFixture = createFixture(async (): Promise<never> => {
      throw new Error("no draw port");
    });
    await assert.rejects(
      openCaptureSession(fixture.host, { subject: null, props: null }),
      /no draw port/u,
    );
    assert.equal(fixture.closed(), 1);
  });

  test("tells the page's last report and the budget when the session fails", async () => {
    const lines: string[] = [];
    const original: typeof console.error = console.error;
    console.error = (text: string): void => void lines.push(text);
    let clock: number = 0;
    try {
      let tell: ((event: object) => void) | undefined;
      let heard: number = 0;
      const fixture: IFixture = createFixture(async (props): Promise<never> => {
        const leave: () => void = props.progress!((): void => void ++heard);
        for (const done of [2, 3, 4, 5])
          tell!({
            type: "stage",
            producer: "cloth",
            subject: "s01",
            stage: "bake",
            count: { done, total: 5 },
          });
        tell!({ type: "stage", subject: "s01", stage: "bake" });
        // A step that is not printed is heard as well.
        assert.equal(heard, 5);
        leave();
        tell!({ type: "statement", staging: "s01", part: "rounds", address: null, milliseconds: 1 });
        assert.equal(heard, 5);
        clock = 5000;
        throw new Error("draw timeout");
      });
      fixture.page.exposeFunction = async (
        _name: string,
        callback: (...args: never[]) => unknown,
      ): Promise<void> => {
        tell = callback as unknown as (event: object) => void;
      };
      await assert.rejects(
        openCaptureSession(fixture.host, { subject: "s01", props: null, now: () => clock }),
        /draw timeout/u,
      );
    } finally {
      console.error = original;
    }
    assert.deepEqual(lines.slice(0, 3), [
      "cloth: s01 bake 2/5",
      "cloth: s01 bake 5/5",
      "mount: s01 bake",
    ]);
    assert.equal(
      lines[3],
      'The draw page at http://127.0.0.1:5173/index.html last reported "mount: s01 bake", 5.0 s before it failed. It may be silent for 120 s; --timeout-ms sets another budget.',
    );
  });

  test("quotes the latest step of a stage when the session fails, though it was not printed", async () => {
    const lines: string[] = [];
    const original: typeof console.error = console.error;
    console.error = (text: string): void => void lines.push(text);
    // One instant, so every step between the first and the last shares its line.
    try {
      let tell: ((event: object) => void) | undefined;
      const fixture: IFixture = createFixture(async (props): Promise<never> => {
        const leave: () => void = props.progress!((): void => undefined);
        for (const done of [2, 3])
          tell!({ type: "stage", producer: "cloth", subject: "s01", stage: "bake", count: { done, total: 5 } });
        leave();
        throw new Error("draw timeout");
      });
      fixture.page.exposeFunction = async (
        _name: string,
        callback: (...args: never[]) => unknown,
      ): Promise<void> => {
        tell = callback as unknown as (event: object) => void;
      };
      await assert.rejects(
        openCaptureSession(fixture.host, { subject: "s01", props: null, now: () => 0 }),
        /draw timeout/u,
      );
    } finally {
      console.error = original;
    }
    assert.equal(lines[0], "cloth: s01 bake 2/5");
    assert.match(lines[1]!, /last reported "cloth: s01 bake 3\/5"/u);
  });

  test("forwards the page's own initialization error instead of waiting out the budget", async () => {
    const fixture: IFixture = createFixture(
      (): Promise<never> => new Promise<never>((): void => undefined),
    );
    const opening: Promise<AutoMovieRenderDrawSession> = openCaptureSession(
      fixture.host,
      {
        subject: null,
        props: null,
      },
    );
    const cause: Error = new Error("SyntaxError in film.ts");
    await Promise.resolve();
    fixture.emitPageError(cause);
    await assert.rejects(opening, (error: Error): boolean => {
      assert.equal(
        error.message,
        "The draw page at http://127.0.0.1:5173/index.html failed during initialization",
      );
      assert.equal(error.cause, cause);
      return true;
    });
    assert.equal(fixture.closed(), 1);
  });

  test("reports a crashed renderer before the draw timeout and closes its page", async () => {
    const fixture: IFixture = createFixture(async (): Promise<never> => {
      fixture.emitCrash();
      await Promise.resolve();
      throw new Error("draw timeout");
    });
    await assert.rejects(
      openCaptureSession(fixture.host, { subject: null, props: null }),
      /The draw page at http:\/\/127\.0\.0\.1:5173\/index\.html crashed/u,
    );
    assert.equal(fixture.closed(), 1);
  });

  test("prefers the session's observer and reports the new page as a host stage", async () => {
    const hostActivity: AutoMovieHostCaptureSession.Activity[] = [];
    const sessionObserver = (): void => undefined;
    const fixture: IFixture = createFixture(
      async (): Promise<never> => {
        throw new Error("stop");
      },
      (activity: AutoMovieHostCaptureSession.Activity): void => {
        hostActivity.push(activity);
      },
    );
    await assert.rejects(
      openCaptureSession(fixture.host, {
        subject: null,
        props: null,
        observe: sessionObserver,
      }),
    );
    assert.equal(fixture.opened[0]!.observe, sessionObserver);
    assert.deepEqual(
      hostActivity.map((activity) => [
        activity.type,
        "stage" in activity ? activity.stage : null,
      ]),
      [
        ["requested", "browser-new-page"],
        ["acknowledged", "browser-new-page"],
      ],
    );
    const fallback: IFixture = createFixture(
      async (): Promise<never> => {
        throw new Error("stop");
      },
      (): void => undefined,
    );
    await assert.rejects(
      openCaptureSession(fallback.host, { subject: null, props: null }),
    );
    assert.equal(fallback.opened[0]!.observe, fallback.host.observe);
  });
});

interface IFixture {
  host: Pick<
    IOpenedCaptureHost,
    "backend" | "browser" | "observe" | "page" | "timeout" | "supersample"
  > & {
    render: Pick<IOpenedCaptureHost["render"], "AutoMovieRenderDrawSession">;
  };
  page: Page;
  opened: AutoMovieRenderDrawSession.IOpenProps[];
  closed(): number;
  emitPageError(error: Error): void;
  emitCrash(): void;
}

function createFixture(
  open: (props: AutoMovieRenderDrawSession.IOpenProps) => Promise<never>,
  observe?: AutoMovieHostCaptureSession.Observer,
): IFixture {
  const opened: AutoMovieRenderDrawSession.IOpenProps[] = [];
  let closes: number = 0;
  let pageError: ((error: Error) => void) | undefined;
  let crash: (() => void) | undefined;
  const refuse = async (): Promise<never> => {
    throw new Error("not used");
  };
  const page: Page = {
    addInitScript: refuse,
    goto: refuse,
    waitForFunction: refuse,
    evaluate: refuse,
    close: async (): Promise<void> => {
      closes += 1;
    },
    on: ((event: string, listener: (error?: Error) => void): void => {
      if (event === "pageerror") pageError = listener;
      if (event === "crash") crash = listener;
    }) as IAutoMovieHostChromium.IPageEvents,
  };
  return {
    host: {
      backend: "swiftshader",
      timeout: 120_000,
      observe,
      page: { url: "http://127.0.0.1:5173/index.html", close: refuse },
      browser: {
        version: (): string => "Chromium 1",
        newPage: async (): Promise<Page> => page,
        close: refuse,
      },
      render: {
        AutoMovieRenderDrawSession: {
          open: (
            props: AutoMovieRenderDrawSession.IOpenProps,
          ): Promise<never> => {
            opened.push(props);
            return open(props);
          },
        },
      },
    },
    page,
    opened,
    closed: (): number => closes,
    emitPageError: (error: Error): void => pageError?.(error),
    emitCrash: (): void => crash?.(),
  };
}
