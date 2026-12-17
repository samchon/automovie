---
name: launcher
description: Routes CLI commands between the standalone launcher and the production's own host.
---

# Launcher

## The production's own SDK

Handle in the launcher only the commands that need no production: help, version, `create` and `add`. They must work without an installed host. Resolve every other command's host from the production's `package.json`, never from the launcher's installation. A globally installed launcher would otherwise run its own SDK release against a production pinned to another.

Forward the original argument vector to the host. The parser may resolve an alias or a help flag to route the request, but the host receives the tokens as typed and in order, including non-ASCII paths. The host therefore resolves each alias again, so define an alias in both parsers.

## A missing host versus a failing host

Give setup instructions only when the host entry itself cannot be resolved. Rethrow every other failure, including one raised inside an installed host, so its cause stays visible. Resolve and load the host once per invocation.

## Loading on demand

Import a command's modules only when that command runs. Help, version and installation then start without loading any SDK module.

## Error reports

Describe an error by its message, each distinct cause and each aggregated error, without stacks. Stop at a cause already listed, since a cyclic cause chain would otherwise never end.

The launcher and the host each keep a copy of this formatter, because the launcher ships without the host. Change both copies together.
