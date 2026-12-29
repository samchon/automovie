---
name: conversion
description: Separates format conversion from compiler calculations and caller decisions.
---

# Format conversion

Base each conversion on the published format, request, structure and units. Never choose a conversion by action, instrument or body. Retain no state between calls.

When a file or clip converts incorrectly, correct the reading of the format or the writing tool's convention for every affected file. Otherwise report the fault in the file. Never patch its content. Follow the [binding rules](../ingest/SKILL.md) even when a tool names joints consistently.

Take geometry, motion and fitted clips from the compiler SDK. Film decides delivery spans, resampling, timing and admission. Recovery reconstructs meshes.

If the SDK lacks a calculation, add it in general form at its owner or report it there. Keep motion resampling, tolerance allocation through a skeleton, score performance and fitting skin to another rig out of Exchange.

Test public namespaces across unrelated files, bodies, sizes and malformed inputs. Check the format constraints and report each omission or conversion. Refuse only when no usable result remains.

Keep shipped source independent of `node:` modules and `three`, including dynamic loads.
