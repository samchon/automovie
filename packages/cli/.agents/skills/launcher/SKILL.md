---
name: launcher
description: Routes CLI commands between the standalone launcher and the production's own host.
---

# Launcher

Handle in the launcher only what needs no production: version, `create`, `add` and their part of help. They must work without an installed host. Resolve every other command's host from the production's `package.json`, never from the launcher's installation. A globally installed launcher would otherwise run its own SDK release against a production pinned to another.

Forward every other word to the host unread, with the tokens as typed and in order, including non-ASCII paths. The host answers for unknown names, options and help.

Give setup instructions only when the host entry itself cannot be resolved. Rethrow every other failure, including one raised inside an installed host, so its cause stays visible.

Import a command's modules only when that command runs, so that version and installation start without loading any SDK module.

The launcher and the host each keep a copy of the error formatter, because the launcher ships without the host. Change both copies together.
