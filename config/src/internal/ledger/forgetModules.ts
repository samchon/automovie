import { vi } from "vitest";

// Test files share one worker, and Vitest keeps the modules of the files before. A module that they
// have read answers without the replacement of a later file, and keeps that of an earlier one. A
// bundled file carries its own modules and loses nothing here.
vi.resetModules();
