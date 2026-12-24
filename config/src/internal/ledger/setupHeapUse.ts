import { recordHeapUse } from "./recordHeapUse.ts";

// Vitest runs this setup again for every test file, before it loads the file,
// so loading counts toward the file and its first test.
recordHeapUse();
